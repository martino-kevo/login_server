import express from "express";
import { signup, signin } from "../../controllers/userController.js";
import path from "node:path";

const router = express.Router();

// Signup route
router.post("/signup", signup);

// Verify email route
router.get("/verify/:userId/:uniqueString", verifyEmail);

// Verified page route
router.get("/verified", (req, res) => {
  res.sendFile(path.join(import.meta.dirname, "../../views/verified.html"));
});

// Signin route
router.post("/signin", signin);

export default router;