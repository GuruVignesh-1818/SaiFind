// =========================================
// 1. IMPORT REQUIRED PACKAGES
// =========================================

// Load environment variables
// .env file nunchi credentials read chestunnam

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { Jimp } = require("jimp");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Import database models and routes
// Database models and routes import chestunnam

const Item = require("./models/Item");
const authRoutes = require("./routes/auth");
const claimRoutes = require("./routes/claims");


// =========================================
// 2. CREATE EXPRESS APPLICATION
// =========================================

const app = express();

const PORT = process.env.PORT || 3000;

// Allow JSON requests
// JSON data ni accept chestunnam

app.use(express.json());

// Serve frontend files
// Frontend files browser ki send chestunnam

app.use(express.static(
    path.join(__dirname, "public")
));

// Connect authentication API

app.use("/api/auth", authRoutes);

// Connect claiming API

app.use("/api/claims", claimRoutes);

console.log("Claim routes connected successfully!");


// =========================================
// 3. CREATE UPLOADS FOLDER
// =========================================

// Store uploaded photographs
// Upload chesina photos ikkada store avutayi

const uploadFolder = path.join(
    __dirname,
    "public",
    "uploads"
);

// Create folder if it does not exist

fs.mkdirSync(uploadFolder, {
    recursive: true
});


// =========================================
// 4. VERIFY LOGIN TOKEN
// =========================================

// Check whether student is logged in
// Student login ayyado ledo check chestunnam

function requireLogin(req, res, next) {

    const authorization = req.headers.authorization;

    if (!authorization ||
        !authorization.startsWith("Bearer ")) {

        return res.status(401).json({
            message: "Please sign in first"
        });
    }

    try {

        const token = authorization.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        const userId =
            decoded.id ||
            decoded.userId ||
            decoded._id ||
            decoded.sub;

        if (!mongoose.isValidObjectId(userId)) {

            return res.status(401).json({
                message: "Invalid login session"
            });
        }

        req.userId = userId;

        next();

    } catch (error) {

        return res.status(401).json({
            message: "Session expired. Please sign in again."
        });
    }
}


// =========================================
// 5. CONFIGURE MULTER
// =========================================

// Temporarily store uploaded image in memory
// Photo ni temporary ga memory lo store chestunnam

const upload = multer({

    storage: multer.memoryStorage(),

    // Maximum photograph size: 5 MB

    limits: {

        fileSize: 5 * 1024 * 1024,

        files: 1,

        fields: 10

    },

    // Accept JPG and PNG photographs

    fileFilter: (req, file, callback) => {

        const allowedTypes = [

            "image/jpeg",

            "image/png"

        ];

        if (allowedTypes.includes(file.mimetype)) {

            callback(null, true);

        } else {

            callback(
                new Error(
                    "Only JPG and PNG images are allowed"
                )
            );
        }
    }

});


// =========================================
// 6. GET ALL ITEMS
// =========================================

// Retrieve reports from MongoDB
// Database nunchi items retrieve chestunnam

app.get("/api/items", async (req, res) => {

    try {

        const items = await Item.find()
            .sort({ createdAt: -1 });

        res.json(items);

    } catch (error) {

        console.error("GET ITEMS ERROR:", error);

        res.status(500).json({

            message: "Unable to retrieve items"

        });
    }

});


// =========================================
// 7. CREATE ITEM WITH PHOTO
// =========================================

// Save report details and photograph
// Item details and photo database lo save chestunnam

app.post(

    "/api/items",

    requireLogin,

    upload.single("image"),

    async (req, res) => {

        let imagePath = "";

        let savedFile = null;

        try {

            console.log("\n============================");

            console.log("NEW ITEM REPORT RECEIVED");

            console.log("============================");

            // Check whether request body exists

            if (!req.body) {

                return res.status(400).json({

                    message: "Item details are missing"

                });
            }

            console.log(
                "Item fields:",
                Object.keys(req.body)
            );

            console.log(
                "Photo received:",
                req.file ? "YES" : "NO"
            );

            // Create item using submitted details

            const item = new Item({

                title: req.body.title,

                description: req.body.description,

                type: req.body.type,

                category: req.body.category,

                location: req.body.location,

                reportedBy: req.userId

            });

            // Check whether a photo was uploaded

            if (req.file) {

                console.log("Processing photograph...");

                // Generate a unique PNG filename
                // Photo ki unique filename create chestunnam

                const filename =
                    crypto.randomUUID() + ".png";

                savedFile = path.join(

                    uploadFolder,

                    filename

                );

                // Process photograph using Jimp
                // Sharp badhulu Jimp use chestunnam

                try {

                    // Read uploaded photograph

                    const photo = await Jimp.read(
                        req.file.buffer
                    );

                    // Verify decoded image format

                    if (!["image/jpeg", "image/png"]
                        .includes(photo.mime)) {

                        throw new Error(
                            "Invalid image format"
                        );
                    }

                    // Check image dimensions

                    const width = photo.bitmap.width;

                    const height = photo.bitmap.height;

                    if (width * height > 25000000) {

                        throw new Error(
                            "Image dimensions are too large"
                        );
                    }

                    // Resize large photographs
                    // Large photos ni resize chestunnam

                    if (width > 1000 || height > 1000) {

                        photo.scaleToFit({

                            w: 1000,

                            h: 1000

                        });
                    }

                    // Save processed photograph

                    await photo.write(savedFile);

                    console.log(
                        "Photograph processed successfully!"
                    );

                } catch (error) {

                    console.error(
                        "IMAGE PROCESSING ERROR:",
                        error
                    );

                    // Remove incomplete photograph

                    await fs.promises.unlink(savedFile)
                        .catch(() => { });

                    return res.status(400).json({

                        message:
                            "Unable to process photograph. Please use a valid JPG or PNG image."

                    });
                }

                // Store photograph URL in MongoDB

                imagePath = "/uploads/" + filename;

                console.log(

                    "Image path:",

                    imagePath

                );

            }

            // Assign image path to item

            item.image = imagePath;

            // Validate complete item before saving

            console.log("Validating item...");

            await item.validate();

            console.log("Item validation successful!");

            // Save item in MongoDB

            console.log("Saving item to MongoDB...");

            await item.save();

            console.log("ITEM SAVED SUCCESSFULLY!");

            res.status(201).json(item);

        } catch (error) {

            console.error("ACTUAL ERROR:", error);

            // Remove photo if database save fails

            if (savedFile) {

                await fs.promises.unlink(savedFile)
                    .catch(() => { });

            }

            console.error("\n============================");

            console.error("ITEM SAVE ERROR:", error);

            console.error("ERROR NAME:", error.name);

            console.error("ERROR MESSAGE:", error.message);

            console.error("ERROR CODE:", error.code);

            console.error("============================\n");

            const status =

                error.name === "ValidationError"

                    ? 400

                    : error.code === 11000

                        ? 409

                        : 500;

            res.status(status).json({

                message: status === 400

                    ? "Invalid item data"

                    : status === 409

                        ? "Duplicate item data"

                        : "Unable to save item"

            });
        }
    }
);


// =========================================
// 8. CHECK SERVER AND CLAIM API
// =========================================

// Check whether the updated server is running
// Updated server run avutundo ledo check chestunnam

app.get("/api/health", (req, res) => {

    res.json({

        message: "SaiFind server is working",

        database: mongoose.connection.readyState === 1
            ? "Connected"
            : "Disconnected",

        imageProcessor: "Jimp",

        claimAPI: "Registered",

        version: "2.0"

    });

});


// =========================================
// 9. HANDLE UNKNOWN API ROUTES
// =========================================

// Return JSON instead of HTML error
// Unknown API request ki JSON response send chestunnam

app.use("/api", (req, res) => {

    res.status(404).json({

        message: "API route not found",

        method: req.method,

        path: req.originalUrl

    });

});


// =========================================
// 10. HANDLE UPLOAD AND SERVER ERRORS
// =========================================

app.use((error, req, res, next) => {

    console.error("SERVER ERROR:", error);

    if (res.headersSent) {

        return next(error);

    }

    // Handle Multer upload errors

    if (error instanceof multer.MulterError) {

        if (error.code === "LIMIT_FILE_SIZE") {

            return res.status(400).json({

                message:
                    "Photo must be smaller than 5 MB"

            });
        }

        if (error.code === "LIMIT_UNEXPECTED_FILE") {

            return res.status(400).json({

                message:
                    "Unexpected photo upload field"

            });
        }

        return res.status(400).json({

            message: "Photo upload failed"

        });
    }

    // Handle unsupported photograph format

    if (error.message ===
        "Only JPG and PNG images are allowed") {

        return res.status(400).json({

            message: error.message

        });
    }

    // Handle invalid JSON

    if (error.type === "entity.parse.failed") {

        return res.status(400).json({

            message: "Invalid JSON request"

        });
    }

    // Handle remaining server errors

    res.status(500).json({

        message: "Something went wrong"

    });

});


// =========================================
// 11. CONNECT TO MONGODB
// =========================================

// Connect application to MongoDB Atlas
// Application ni database ki connect chestunnam

mongoose.connect(process.env.MONGO_URI)

    .then(() => {

        console.log(
            "MongoDB connected successfully!"
        );

        // Start Express server

        const server = app.listen(PORT, () => {

            console.log(
                "SaiFind server is running!"
            );

            console.log(
                `http://localhost:${PORT}`
            );

            console.log(
                "Photo upload system is ready!"
            );

            console.log(
                "Claim API is ready!"
            );

            console.log(
                "Jimp image processing is ready!"
            );

        });

        // Handle server startup errors

        server.on("error", async error => {

            if (error.code === "EADDRINUSE") {

                console.error(
                    "Port " + PORT + " is already in use."
                );

            } else {

                console.error(
                    "SERVER STARTUP ERROR:",
                    error.message
                );

            }

            await mongoose.disconnect();

            process.exitCode = 1;

        });

    })

    .catch(error => {

        console.error(
            "Database connection failed"
        );

        console.error(error.message);

        process.exitCode = 1;

    });


// =========================================
// END OF SAIFIND SERVER.JS
// =========================================