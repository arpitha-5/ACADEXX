const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const seatingController = require("../controllers/seatingController");

// Development convenience: allow admin role to access seating endpoints when not in production
const seatingAllowedRoles = process.env.NODE_ENV === 'production' ? ['seating'] : ['seating', 'admin'];

router.get("/dashboard", authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.getDashboard);

// Save seating dataset (overwrites previous)
router.post('/save', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.saveSeating);

// Load seating dataset
router.get('/load', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.loadSeating);

// Send hall-ticket email for a student
router.post('/send', authMiddleware, roleMiddleware(seatingAllowedRoles), seatingController.sendHallTicketEmail);

module.exports = router;
