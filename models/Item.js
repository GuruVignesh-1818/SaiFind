// =========================================
// 1. IMPORT MONGOOSE
// =========================================

// Import Mongoose package
// Mongoose package ni import chestunnam

const mongoose = require("mongoose");


// =========================================
// 2. CREATE ITEM SCHEMA
// =========================================

// Define item structure in MongoDB
// Database lo item structure define chestunnam

const itemSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },

    description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },

    type: {
        type: String,
        enum: ["Lost", "Found"],
        required: true
    },

    category: {
        type: String,
        enum: [
            "Electronics",
            "Accessories",
            "Stationery",
            "Personal"
        ],
        required: true
    },

    location: {
        type: String,
        required: true,
        trim: true
    },


    // =====================================
    // 3. ITEM PHOTOGRAPH
    // =====================================

    // Store uploaded photo path
    // Upload chesina photo path store chestunnam

    image: {
        type: String,
        default: ""
    },


    // =====================================
    // 4. REPORTER INFORMATION
    // =====================================

    // Store the ID of the reporting student
    // Report chesina student ID store chestunnam

    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },


    // =====================================
    // 5. ITEM RECOVERY STATUS
    // =====================================

    // Active means item is not yet returned
    // Returned ante item owner ki ichesaru

    status: {
        type: String,
        enum: ["Active", "Returned"],
        default: "Active"
    },


    // =====================================
    // 6. RETURNED DATE AND TIME
    // =====================================

    // Store when the item was returned
    // Item eppudu return chesaro store chestunnam

    returnedAt: {
        type: Date,
        default: null
    },


    // =====================================
    // 7. RECOVERED BY STUDENT
    // =====================================

    // Store the student who received the item
    // Item receive chesina student ID store chestunnam

    returnedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    }

}, {

    // Automatically store creation and update dates
    // Creation and update dates automatic ga store avutayi

    timestamps: true

});


// =========================================
// 8. EXPORT ITEM MODEL
// =========================================

module.exports = mongoose.model("Item", itemSchema);