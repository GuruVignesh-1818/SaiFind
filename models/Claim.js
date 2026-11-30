// Import Mongoose
// Mongoose package ni import chestunnam

const mongoose = require("mongoose");

// Create Claim schema
// Claim details database lo store chestunnam

const claimSchema = new mongoose.Schema({

    // Item being claimed
    // Claim chestunna item ID

    item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true
    },

    // Student who submitted the claim
    // Claim submit chesina student ID

    claimant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Student who originally reported the item
    // Item report chesina student ID

    reporter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Proof of ownership
    // Item thanadhe ani cheppadaniki proof

    proof: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },

    // Claim approval status
    // Claim approve ayyindha ledha ani status

    status: {
        type: String,
        enum: [
            "Pending",
            "Approved",
            "Rejected"
        ],
        default: "Pending"
    }

}, {

    // Automatically store date and time

    timestamps: true

});

// Prevent duplicate claims from the same student

claimSchema.index(
    { item: 1, claimant: 1 },
    { unique: true }
);

// Export Claim model
claimSchema.index(
    { item: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: "Approved"
        }
    }
);
module.exports = mongoose.model(
    "Claim",
    claimSchema
);