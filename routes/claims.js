// =========================================
// IMPORT REQUIRED PACKAGES
// =========================================

const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

// Import database models
// Database models ni import chestunnam

const Claim = require("../models/Claim");
const Item = require("../models/Item");

const router = express.Router();


// =========================================
// 1. VERIFY USER LOGIN
// =========================================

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

        req.userId =
            decoded.id ||
            decoded.userId ||
            decoded._id ||
            decoded.sub;

        if (!mongoose.isValidObjectId(req.userId)) {

            return res.status(401).json({
                message: "Invalid login session"
            });
        }

        next();

    } catch (error) {

        res.status(401).json({
            message: "Please sign in again"
        });
    }
}


// =========================================
// 2. SUBMIT A CLAIM
// =========================================

router.post("/", requireLogin, async (req, res) => {

    try {

        const { itemId, proof } = req.body;

        // Validate submitted details
        // Submit chesina details check chestunnam

        if (!mongoose.isValidObjectId(itemId) ||
            typeof proof !== "string" ||
            !proof.trim() ||
            proof.trim().length > 1000) {

            return res.status(400).json({
                message: "Valid item and ownership proof are required"
            });
        }

        // Find the reported item

        const item = await Item.findById(itemId);

        if (!item) {

            return res.status(404).json({
                message: "Item not found"
            });
        }
        // Prevent claims on already returned items
        // Return ayina items ni claim cheyakunda prevent chestunnam

        if (item.status === "Returned") {

            return res.status(400).json({

                message: "This item has already been reunited with its owner"

            });

        }
        // Only found items can be claimed

        if (item.type !== "Found") {

            return res.status(400).json({
                message: "Only found items can be claimed"
            });
        }

        // Check whether reporter exists

        if (!item.reportedBy) {

            return res.status(400).json({
                message: "This report has no registered owner"
            });
        }

        // Prevent students claiming their own reports

        if (item.reportedBy.toString() ===
            req.userId.toString()) {

            return res.status(400).json({
                message: "You cannot claim your own report"
            });
        }

        // Check whether an approved claim exists

        const approvedClaim = await Claim.findOne({
            item: itemId,
            status: "Approved"
        });

        if (approvedClaim) {

            return res.status(400).json({
                message: "This item already has an approved claim"
            });
        }

        // Check duplicate claim

        const existingClaim = await Claim.findOne({

            item: itemId,
            claimant: req.userId

        });

        if (existingClaim) {

            return res.status(400).json({
                message: "You have already claimed this item"
            });
        }

        // Create a new claim
        // New claim database lo create chestunnam

        const claim = await Claim.create({

            item: itemId,

            claimant: req.userId,

            reporter: item.reportedBy,

            proof: proof.trim(),

            status: "Pending"

        });

        res.status(201).json({

            message: "Claim submitted successfully!",

            claim

        });

    } catch (error) {

        console.error("CLAIM ERROR:", error.message);

        if (error.code === 11000) {

            return res.status(409).json({
                message: "A claim already exists"
            });
        }

        res.status(500).json({
            message: "Unable to submit claim"
        });
    }
});


// =========================================
// 3. VIEW MY SUBMITTED CLAIMS
// =========================================

router.get("/my", requireLogin, async (req, res) => {

    try {

        const claims = await Claim.find({

            claimant: req.userId

        })

            .populate("item", "title image location type status returnedAt")

            .populate("reporter", "name username")

            .sort({ createdAt: -1 });

        res.json(claims);

    } catch (error) {

        res.status(500).json({
            message: "Unable to retrieve claims"
        });
    }
});


// =========================================
// 4. VIEW RECEIVED CLAIMS
// =========================================

router.get("/received", requireLogin, async (req, res) => {

    try {

        const claims = await Claim.find({

            reporter: req.userId

        })

            .populate("item", "title image location type status returnedAt")

            .populate("claimant", "name username")

            .sort({ createdAt: -1 });

        res.json(claims);

    } catch (error) {

        res.status(500).json({
            message: "Unable to retrieve received claims"
        });
    }
});


// =========================================
// 5. APPROVE OR REJECT A CLAIM
// =========================================

router.patch("/:id", requireLogin, async (req, res) => {

    try {

        const { status } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {

            return res.status(400).json({
                message: "Invalid claim ID"
            });
        }

        // Accept only Approved or Rejected

        if (!["Approved", "Rejected"].includes(status)) {

            return res.status(400).json({
                message: "Invalid claim status"
            });
        }

        const claim = await Claim.findById(req.params.id);

        if (!claim) {

            return res.status(404).json({
                message: "Claim not found"
            });
        }

        // Only original reporter can approve or reject

        if (claim.reporter.toString() !==
            req.userId.toString()) {

            return res.status(403).json({
                message: "You are not authorized"
            });
        }

        // Prevent changing completed decisions

        if (claim.status !== "Pending") {

            return res.status(400).json({
                message: "Claim has already been reviewed"
            });
        }

        if (status === "Approved") {

            const approved = await Claim.findOne({

                item: claim.item,
                status: "Approved"

            });

            if (approved) {

                return res.status(409).json({
                    message: "Another claim is already approved"
                });
            }
        }

        // Update claim status

        const updatedClaim = await Claim.findOneAndUpdate(

            {
                _id: claim._id,
                status: "Pending"
            },

            {
                $set: { status: status }
            },

            {
                new: true,
                runValidators: true
            }

        );

        if (!updatedClaim) {

            return res.status(409).json({
                message: "Claim has already been reviewed"
            });
        }

        res.json({

            message: "Claim " + status.toLowerCase() +
                " successfully!",

            claim: updatedClaim

        });

    } catch (error) {

        console.error("CLAIM UPDATE ERROR:", error.message);

        if (error.code === 11000) {

            return res.status(409).json({
                message: "Another claim is already approved"
            });
        }

        res.status(500).json({
            message: "Unable to update claim"
        });
    }
});


// =========================================
// EXPORT ROUTER
// =========================================
// =========================================
// 6. MARK ITEM AS RETURNED
// =========================================

// Confirm that the item has been handed over
// Item owner ki return chesaro confirm chestunnam

router.patch("/:id/return", requireLogin, async (req, res) => {

    try {

        // Validate claim ID
        // Claim ID correct ga undo check chestunnam

        if (!mongoose.isValidObjectId(req.params.id)) {

            return res.status(400).json({
                message: "Invalid claim ID"
            });

        }

        // Find claim in MongoDB

        const claim = await Claim.findById(req.params.id);

        if (!claim) {

            return res.status(404).json({
                message: "Claim not found"
            });

        }

        // Only the reporter can confirm handover
        // Report chesina student matrame return confirm cheyali

        if (claim.reporter.toString() !==
            req.userId.toString()) {

            return res.status(403).json({
                message: "You are not authorized"
            });

        }

        // Claim must be approved before returning

        if (claim.status !== "Approved") {

            return res.status(400).json({
                message: "Approve the claim first"
            });

        }

        // Update item recovery status
        // MongoDB lo item status update chestunnam

        const item = await Item.findOneAndUpdate(

            {
                _id: claim.item,
                reportedBy: req.userId,
                type: "Found",
                status: { $ne: "Returned" }
            },

            {
                $set: {

                    status: "Returned",

                    returnedAt: new Date(),

                    returnedTo: claim.claimant

                }
            },

            {
                new: true,
                runValidators: true
            }

        );

        if (!item) {

            return res.status(409).json({
                message: "Item unavailable or already returned"
            });

        }

        // Send success response

        res.json({

            message: "Item successfully reunited with its owner!",

            item: item

        });

    } catch (error) {

        console.error("RETURN ITEM ERROR:", error.message);

        res.status(500).json({
            message: "Unable to update item recovery status"
        });

    }

});
module.exports = router;