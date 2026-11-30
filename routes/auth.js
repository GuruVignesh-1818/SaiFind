// Import required packages
// Required packages ni import chestunnam
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

// ================= REGISTER API =================

router.post("/register", async (req, res) => {

    try {

        // Receive user details
        // Frontend nunchi user details teesukuntunnam
        const { name, username, email, password } = req.body;

        // Validate input
        // Anni fields correct ga unnayo check chestundi
        if (![name, username, email, password].every(
            value => typeof value === "string" && value.trim()
        )) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const cleanEmail = email.trim().toLowerCase();
        const cleanUsername = username.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
            return res.status(400).json({
                message: "Choose a valid username"
            });
        }

        // Check password length
        // Password minimum 8 characters undali
        if (password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Password must be 8 to 72 bytes"
            });
        }

        // Check whether user already exists
        // User already register ayyado check chestundi
        const existingUser = await User.findOne({
            $or: [
                { email: cleanEmail },
                { username: cleanUsername }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email or username already exists"
            });
        }

        // Hash the password securely
        // Original password database lo store cheyyamu
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create new user
        // Database lo new user create chestunnam
        const user = await User.create({
            name: name.trim(),
            username: cleanUsername,
            email: cleanEmail,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Account created successfully",
            userId: user._id
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email or username already exists"
            });
        }

        res.status(500).json({
            message: "Registration failed"
        });
    }
});


// ================= LOGIN API =================

router.post("/login", async (req, res) => {

    try {

        // Receive username/email and password
        // Login details teesukuntunnam
        const { identifier, password } = req.body;

        if (typeof identifier !== "string" ||
            typeof password !== "string" ||
            !identifier.trim() || !password) {
            return res.status(400).json({
                message: "Login details are required"
            });
        }

        const loginId = identifier.trim().toLowerCase();

        // Find user using email or username
        // Email leda username tho user ni search chestundi
        const user = await User.findOne({
            $or: [
                { email: loginId },
                { username: loginId }
            ]
        }).select("+password");

        // Verify user and password
        // Password correct ga undo check chestundi
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: "Invalid login credentials"
            });
        }

        // Generate authentication token
        // Login successful ayyaka token generate chestundi
        const token = jwt.sign(
            { userId: user._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );

        res.json({
            message: "Login successful",
            token: token,
            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {

        res.status(500).json({
            message: "Login failed"
        });
    }
});

module.exports = router;