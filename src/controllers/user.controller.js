import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {User} from "../models/user.model.js";
import uploadtocloudinary from "../utils/cloudinary.js";
import apiResponse from "../utils/ApiResponse.js";
const registerUser = asyncHandler(async (req, res) => {
  //step 1:get the user details from frontend
     const { username, email, password,fullName} = req.body;
     console.log("User details received:", { username, email, password, fullName });



  //step 2:validate the user details

  if(
    [fullName,username,email,password].some((field)=>field?.trim() === "" || field === undefined || field === null)
  ){
      throw new ApiError(400,"All fields are required");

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
  return res.status(200).json(apiResponse(200, "User registered successfully", createdUser));
});

const loginUser = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, message: "User logged in successfully" });
});

export { registerUser, loginUser };