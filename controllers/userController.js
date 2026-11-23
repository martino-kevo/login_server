import User from "../models/User.js";
import bcrypt from "bcrypt";

// Any status code that is not 200, 201 or 204 means failed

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
      return res.status(201).json({
        message: "Signup successful",
        data: user,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        message: `An error occurred while registering user: ${error.message}`,
      });
    }
  }
};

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
