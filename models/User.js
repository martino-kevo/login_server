import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
        select: false, // Exclude the password field from query results by default
    },
    dateOfBirth: {
        type: Date,
        required: true,
    },
    verified: {
        type: Boolean,
        default: false,
    }
})

const User = mongoose.model("User", UserSchema);

export default User;