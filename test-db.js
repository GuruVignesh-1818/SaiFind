// Load private credentials from the .env file
// .env file nunchi database details read chestundi
require("dotenv").config();

// Import Mongoose package
// MongoDB connection kosam Mongoose use chestham
const mongoose = require("mongoose");

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)

    // If the connection is successful
    .then(async () => {
        console.log("MongoDB connected successfully!");
        await mongoose.disconnect();
    })

    // If the connection fails
    .catch((error) => {
        console.log("Database connection failed");
        console.log(error.message);
        process.exitCode = 1;
    });