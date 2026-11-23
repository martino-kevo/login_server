import User from "../models/User.js";
import UserVerification from "../models/UserVerification.js";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import { v4 as uuidv4 } from "uuid";
import transporter from "../config/nodemailerTrans.js";

// Any status code that is not 200, 201 or 204 means failed

// Testing email sending
transporter.verify((error, success) => {
  if (error) console.log(error);
  console.log("Ready for messages");
  console.log(success);
});

export const signup = async (req, res) => {
  let { name, email, password, dateOfBirth } = req.body; // Destructure the request body to get user details

  // Remove leading and trailing whitespace
  name = name.trim();
  email = email.trim();
  password = password.trim();
  dateOfBirth = dateOfBirth.trim();

  // Check if any of the required fields are empty
  if (!name || !email || !password || !dateOfBirth) {
    return res.status(400).json({ message: "Empty input fields" });
  } else if (!/^[a-zA-Z ]*$/.test(name)) {
    // Validate that the name contains only letters and spaces
    return res.status(422).json({ message: "Invalid name entered" });
  } else if (!/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email)) {
    // Validate the email format using a regular expression
    return res.status(422).json({ message: "Invalid email entered" });
  } else if (!new Date(dateOfBirth).getTime()) {
    // Check if the date of birth is a valid date
    return res.status(422).json({ message: "Invalid date of birth entered" });
  } else if (password.length < 8) {
    // Check if the password length is less than 8 characters
    return res.status(422).json({ message: "Password is too short" });
  } else {
    try {
      const duplicateUser = await User.findOne({ email }).exec(); // Check if a user with the given email already exists in the database
      if (duplicateUser)
        // A user already exists
        return res.status(409).json({
          message: "User with the provided email already exists",
        });

      // Password hashing
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create a new user
      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        dateOfBirth,
      });
      // Handle email verification
      sendVerificationEmail(user, res);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        message: `An error occurred while registering user: ${error.message}`,
      });
    }
  }
};

// Send verification email to the user
async function sendVerificationEmail({ _id, email }, res) {
  // URL to be used in the email
  const currentUrl = "http://localhost:8500/";

  const uniqueString = uuidv4() + _id; // Generate a unique string for email verification

  // Set up email options
  const mailOptions = {
    from: process.env.AUTH_EMAIL,
    to: email,
    subject: "Verify your email",
    html: `<p>Verify your email address to complete the signup and login into your account.</p><p>This link <b>expires in 6 hours</b>.</p><p>Press <a href=${
      currentUrl + "api/user/verify/" + _id + "/" + uniqueString
    }>here</a> to proceed.</p>`,
  };

  try {
    // Hash the unique string
    const hashedUniqueString = await bcrypt.hash(uniqueString, 10);

    // Create a new UserVerification document in the database
    const newVerification = await UserVerification.create({
      userId: _id,
      uniqueString: hashedUniqueString,
      expiresAt: Date.now() + 21600000, // 6 hours in milliseconds
    });

    // Send the verification email
    await transporter.sendMail(mailOptions);
    return res.status(201).json({
      message: "Verification email sent",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: `An error occurred while sending verification email: ${error.message}`,
    });
  }
}

export const verifyEmail = async (req, res) => {
  let { userId, uniqueString } = req.params; // Destructure the request parameters to get userId and uniqueString

  // Check if there's a UserVerification document for the given userId
  try {
    const verificationRecord = await UserVerification.findOne({ userId }).exec();
    if (!verificationRecord) {
      return res.status(404).json({ message: "Verification record does not exist or has been verified. Please sign up or log in." });
    }

    // Check if the verification record has expired
    if (verificationRecord.expiresAt < Date.now()) {
      // Delete the expired verification record and the associated user account
      await UserVerification.deleteOne({ userId }).exec(); 
      await User.deleteOne({ _id: userId }).exec();

      let message = "Verification link has expired. Please request a new one or sign up again.";

      res.redirect(`api/user/verified/error=true&message=${encodeURIComponent(message)}`);
    }

    // Compare the unique string from the request with the hashed unique string in the database
    const isMatch = await bcrypt.compare(uniqueString, verificationRecord.uniqueString);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid verification link." });
    }

    // Update the user's email verification status
    await User.updateOne({ _id: userId }, { verified: true }).exec();
    // Delete the verification record
    await UserVerification.deleteOne({ userId }).exec();

    let message = "Email verified successfully. You can now log in.";

    res.redirect(`api/user/verified/error=false&message=${encodeURIComponent(message)}`); // Redirect to the verified page after successful verification
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: `An error occurred while verifying email: ${error.message}`,
    });
  }
}

export const signin = async (req, res) => {
  let { email, password } = req.body; // Destructure the request body to get email and password

  // Remove leading and trailing whitespace
  email = email.trim();
  password = password.trim();

  // Check if email or password is empty
  if (!email || !password)
    return res.status(400).json({ message: "Email and password are required" });

  // Validate the email format using a regular expression
  if (!/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email))
    return res.status(422).json({ message: "Invalid email entered" });

  try {
    const foundUser = await User.findOne({ email }).exec(); // Find a user with the provided email in the database
    if (!foundUser) return res.status(401).json({ message: "User not found" });

    const passwordsMatch = await bcrypt.compare(password, foundUser.password); // Compare the passwords
    if (passwordsMatch) {
      return res.json({
        message: "Signin successful",
        data: foundUser,
      });
    }
    return res.status(401).json({ message: "Invalid password entered!" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
        message: `An error occurred while trying to login user: ${error.message}`,
      });
  }
};

// else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(password)) {
//         return res.status(422).json({
//             message: "Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character",
//         });
//     }
