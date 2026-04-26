const express = require("express");
const router = express.Router();
const fetchUser = require('../middleware/fetchUser');
const Alumni = require("../models/Alumni");

// ROUTE 1: Get all alumni details using: GET "/api/alumni/fetchall". Login required.
router.get('/fetchall', fetchUser, async (req, res) => {
    try {
        const alumni = await Alumni.find().select("-password");
        res.json(alumni);
    } catch (error) {
        console.error(error.message);
        res.status(500).send("Internal Server Error");
    }
});

// ROUTE 1b: Get current logged-in alumni details using: GET "/api/alumni/me". Login required.
router.get('/me', fetchUser, async (req, res) => {
    console.log('🔍 /api/alumni/me route called');
    console.log('User from token:', req.user);
    console.log('Headers:', req.headers);
    try {
        const alumni = await Alumni.findById(req.user.id).select("-password");
        console.log('Found alumni:', alumni ? 'YES' : 'NO');
        console.log('Alumni data:', alumni);
        if (!alumni) {
            console.log('Alumni not found for ID:', req.user.id);
            return res.status(404).json({ error: "User not found" });
        }
        console.log('Returning alumni data');
        res.setHeader('Content-Type', 'application/json');
        res.json(alumni);
    } catch (error) {
        console.error('Error in /me route:', error.message);
        console.error('Error stack:', error.stack);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// ROUTE 2: Update an existing alumni using: PUT "/api/alumni/updatealumni/:id". Login required.
router.put('/updatealumni/:id', fetchUser, async (req, res) => {
    const { firstName, lastName, phoneNumber, email, employmentStatus, department, graduationYear, salary } = req.body;
    try {
        // Create a newAlumni object with updated fields
        const newAlumni = {};
        if (firstName) { newAlumni.firstName = firstName };
        if (lastName) { newAlumni.lastName = lastName };
        if (email) { newAlumni.email = email };
        if (phoneNumber) { newAlumni.phoneNumber = phoneNumber };
        if (employmentStatus) { newAlumni.employmentStatus = employmentStatus };
        if (department) { newAlumni.department = department };
        if (graduationYear) { newAlumni.graduationYear = graduationYear };
        if (salary) { newAlumni.salary = parseInt(salary) };

        // Find the alumni to be updated and update it
        let alumni = await Alumni.findById(req.params.id);
        if (!alumni) { return res.status(404).send("Not Found") }

        // Security Check: Only allow user to update their own profile (or add Admin check)
        if (alumni._id.toString() !== req.user.id) {
            return res.status(401).send("Not Allowed");
        }

        alumni = await Alumni.findByIdAndUpdate(req.params.id, { $set: newAlumni }, { new: true });
        res.json({ alumni });
    } catch (error) {
        console.error(error.message);
        res.status(500).send("Internal Server Error");
    }
});

// ROUTE 3: Delete an alumni profile using: DELETE "/api/alumni/deletealumni/:id". Login required.
router.delete('/deletealumni/:id', fetchUser, async (req, res) => {
    try {
        let alumni = await Alumni.findById(req.params.id);
        if (!alumni) {
            return res.status(404).json({ error: "Alumni not found" });
        }

        // Allow deletion if user is Admin OR if user is deleting their own profile
        if (req.user.role !== 'admin' && alumni._id.toString() !== req.user.id) {
            return res.status(403).json({ error: "Admin access required to delete this alumni" });
        }

        alumni = await Alumni.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: "Alumni profile has been deleted", alumni });
    } catch (error) {
        console.error("Delete alumni error:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = router;