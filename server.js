import dotenv from "dotenv";
import express from "express";
import rootRouter from "./routes/root.js";
import userRouter from "./routes/api/userRoutes.js";
import { connectDB } from "./config/dbConn.js";
import mongoose from "mongoose";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8500;

// connect to MongoDB
connectDB();

// built-in middleware for json
app.use(express.json());

// routes
app.use("/", rootRouter);
app.use("/api/user", userRouter);

mongoose.connection.once("open", () => {
  console.log("Connected to MongoDB");
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});