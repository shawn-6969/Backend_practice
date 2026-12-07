import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config({ path: "./.env" });
import connectDB from "./db/index.js";

//second method to connect to the database
connectDB();


























/*
1st method to connect to the database

import express from "express"

const app=express()

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(`${process.env.MONGODB_URL}/${DB_NAME}`)
    app.on("error",(error)=> {
      console.log("ERRR:",error);
      throw error
    })
    app.listen(process.env.PORT, () => {
      console.log(`Server is running on port ${process.env.PORT}`);
    });
  }
  catch (error) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
  }
};
*/