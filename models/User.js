// Import mongoose package
// MongoDB database tho communicate cheyadaniki
const mongoose = require("mongoose");

// Create user schema
// User details database lo ela store avvalo define chestundi
const userSchema = new mongoose.Schema({

    // Full name of the user
    // User peru store chestundi
    name: {
        type: String,
        required: true,
        trim: true
    },

    // Username of the user
    // Prathi user ki unique username untundi
    username: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    // Email address of the user
    // Duplicate email addresses allow cheyadu
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    // Hashed password of the user
    // Original password direct ga store cheyakudadhu
    password: {
        type: String,
        required: true,
        select: false
    }

}, {
    // Automatically store creation and update dates
    timestamps: true
});

// Create and export User model
// Vere files lo User model use cheyadaniki
module.exports = mongoose.model("User", userSchema);