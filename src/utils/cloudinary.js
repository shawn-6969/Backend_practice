import {v2 as cloudinary} from "cloudinary"
import fs from "fs"
import env from "dotenv"
env.config({ path: "./.env" });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

const uploadToCloudinary = async (filePath, folder) => {
  try {
    const result = await cloudinary.uploader.upload(filePath,{ folder });
    fs.unlinkSync(filePath); // Delete the local file after upload
    console.log("File uploaded to Cloudinary:", result.secure_url);
    return result.secure_url; // Return the URL of the uploaded file
  } catch (error) {
    fs.unlinkSync(filePath); // Delete the local file even if upload fails
    console.error("Error uploading to Cloudinary:", error);
    throw new Error("Failed to upload file to Cloudinary");
  }
};
export default uploadToCloudinary;
