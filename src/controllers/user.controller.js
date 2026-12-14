import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {User} from "../models/user.model.js";
import uploadtocloudinary from "../utils/cloudinary.js";
import apiResponse from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

const generateAccessAndRefreshTokens=async(userId)=>{
    const user=await User.findById(userId);
    if(!user){
      throw new ApiError(404,"User not found");
    }

    const accessToken=await user.generateAccessToken();
    const refreshToken=await user.generateRefreshToken();

    user.refreshToken=refreshToken;
    await user.save({validateBeforeSave:false});
    return {accessToken,refreshToken};
  }
  
const registerUser = asyncHandler(async (req, res) => {
  //step 1:get the user details from frontend
     const { username, email, password,fullName} = req.body;
     console.log("User details received:", { username, email, fullName });



  //step 2:validate the user details

  if(
    [fullName,username,email,password].some((field)=>field?.trim() === "" || field === undefined || field === null)
  ){
      throw new ApiError(401,"All fields are required");

    }
    //we can also add more validation for email format, password strength, etc.

  //step 3:check if the user already exists in the database(username or email)
  const existingUser = await User.findOne({ $or: [{ username }, { email }] });
  if (existingUser) {
    throw new ApiError(409, "User with email or username already exists");
  }

  //step 4:check whether the images ,check for avatar
  req.files = req.files || {};
  const avatarFileLocalpath = req.files.avatar ? req.files.avatar[0] ? req.files.avatar[0].path : null : null;
  const coverImageFileLocalpath = req.files.coverImage ? req.files.coverImage[0] ? req.files.coverImage[0].path : null : null;
  console.log(req.files);
  if(!avatarFileLocalpath ) {
    throw new ApiError(400, "Avatar file is required");
  }


  //step 5:upload them to cloudinary
  const avatarUrl = await uploadtocloudinary(avatarFileLocalpath, "avatars");
  const coverImageUrl = coverImageFileLocalpath ? await uploadtocloudinary(coverImageFileLocalpath, "coverImages") : null;
  if(!avatarUrl) {
    throw new ApiError(500, "Failed to upload avatar to Cloudinary");
  }
  //step 6:create the user object(create entry in db)
  const user = await User.create({
    username: username.toLowerCase(),
    email,
    password,
    avatar: avatarUrl,
    coverImage: coverImageUrl? coverImageUrl : "",
    fullName
  });
  
  //step 7:remove refresh tken and password from the user object
  //step 8:check for user creation
  const createdUser = await User.findById(user._id).select("-password -refreshToken");
  if(!createdUser) {
    throw new ApiError(500, "Failed to create user");
  }
  //step 9:return response to the frontend
  return res.status(200).json(new apiResponse(200, "User registered successfully", createdUser));
});

const loginUser = asyncHandler(async (req, res) => {
  //step 1:extract data from request body
  const reqBody=req.body
  const {email,username,password}=reqBody;
  if(!(username || email)){
    throw new ApiError(400,"Username or email is required")

  }
  


  //step 2:validate the data on the basis of email or username
  

  //step 3:check if the user exists in the database

  const user=await User.findOne({$or:[{username},{email}]})
  if(!user){
    throw new ApiError(404,"User not found")
    
  }

  //step 4:compare the password with the hashed password in the database
  const isPasswordValid = await user.comparePassword(password);
  if(!isPasswordValid){
    throw new ApiError(401,"Invalid password")
  }
  //step 5:generate access token and refresh token
  const {accessToken,refreshToken}=await generateAccessAndRefreshTokens(user._id)
  
  //step 7:send cookie with refresh token to the frontend
  const loggedInUser=await User.findById(user._id).select("-password -refreshToken")
  const options={
    httpOnly:true,
    secure:process.env.NODE_ENV==="production"?true:false,
  }
  

  //step 8:return response to the frontend with access token and user details
  return res.status(200).cookie("refreshToken",refreshToken,options).cookie("accessToken",accessToken,options).json(new apiResponse(200,"User logged in successfully",{accessToken,user:loggedInUser,refreshToken}));
 });
 const logoutUser=asyncHandler(async(req,res)=>{
   await User.findByIdAndUpdate(req.user._id,{$unset:{refreshToken:1}},{new:true})
  const options={
    httpOnly:true,
    secure:process.env.NODE_ENV==="production"?true:false,
  }
   return res.status(200).clearCookie("refreshToken",options).clearCookie("accessToken",options).json(new apiResponse(200,"User logged out successfully"));
 })
 const refreshAccessToken=asyncHandler(async(req,res)=>{
  const incomingRefreshToken=req.cookies.refreshToken || req.headers.authorization?.split(" ")[1];
  if(!incomingRefreshToken){
    throw new ApiError(401,"Unauthorized request");
  }
  const decodedToken=jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET)
  const user=await User.findById(decodedToken?._id)
  if(!user){
    throw new ApiError(401,"Invalid refresh token");
  }
  if(incomingRefreshToken!==user.refreshToken){
    throw new ApiError(401,"Refresh token is expired or used");
    
  }
  const {accessToken,refreshToken: newRefreshToken}=await generateAccessAndRefreshTokens(user._id)
  const options={
    httpOnly:true,
    secure:process.env.NODE_ENV==="production"?true:false,
  }
  return res.status(200).cookie("refreshToken",newRefreshToken,options).cookie("accessToken",accessToken,options).json(new apiResponse(200,"New access token generated successfully",{accessToken,user:loggedInUser,refreshToken:newRefreshToken}));
 })
 const changePassword=asyncHandler(async(req,res)=>{
  const {oldPassword,newPassword}=req.body;
  const user=await User.findById(req.user._id);
  if(!user){
    throw new ApiError(404,"User not found");
  }
  const isPasswordValid=await user.comparePassword(oldPassword);
  if(!isPasswordValid){
    throw new ApiError(401,"Invalid old password");
  }
  user.password=newPassword;
  await user.save({validateBeforeSave:false});
  return res.status(200).json(new apiResponse(200,"Password changed successfully"));
 })
 const getUserProfile=asyncHandler(async(req,res)=>{
  const user=await User.findById(req.user._id).select("-password -refreshToken");
  return res.status(200).json(new apiResponse(200,"User profile fetched successfully",user));
 })
 const updateUserProfile=asyncHandler(async(req,res)=>{
  const {fullName,username,email}=req.body;
  const user=await User.findById(req.user._id);
  if(!user){
    throw new ApiError(404,"User not found");
  }
  if(!fullName && !username && !email){
    throw new ApiError(400,"At least one field is required to update");
  }
  if(fullName){
    user.fullName=fullName;
  }
  if(username){
    user.username=username;
  }
  if(email){
    user.email=email;
  }
  await user.save({validateBeforeSave:false});
  return res.status(200).json(new apiResponse(200,"User profile updated successfully",user));
 })
 const updateUserAvatar=asyncHandler(async(req,res)=>{
  const user=await User.findById(req.user._id);
  if(!user){
    throw new ApiError(404,"User not found");
  }
  if(!req.file){
    throw new ApiError(400,"Avatar image is required");
  }
  const avatarUrl=await uploadtocloudinary(req.file.path,"avatars")
  user.avatar=avatarUrl;
  await user.save({validateBeforeSave:false});
  return res.status(200).json(new apiResponse(200,"User avatar updated successfully",user));
 })
const updateUserCoverImage=asyncHandler(async(req,res)=>{
  if(!req.file){
    throw new ApiError(400,"Cover image is required");
  }
  const coverImageUrl=await uploadtocloudinary(req.file.path,"coverImage")
  const user=await User.findByIdAndUpdate(req.user._id,{$set:{coverImage:coverImageUrl}},{new:true})
  if(!user){
    throw new ApiError(404,"User not found");
  }
  return res.status(200).json(new apiResponse(200,"User cover image updated successfully",user));
 })

export { registerUser, loginUser,logoutUser,refreshAccessToken,changePassword,getUserProfile,updateUserProfile,updateUserAvatar,updateUserCoverImage  };  