const express = require('express');
const router = express.Router();

const hallTicketController = require('../controllers/hallTicketController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Generate hall tickets (Seating Manager/Admin only)
router.post('/generate', hallTicketController.generateHallTickets);

// Get hall ticket for a specific student and exam
router.get('/student/:studentId/:examId', hallTicketController.getStudentHallTicket);

// Get all hall tickets for a student
router.get('/student/:studentId', hallTicketController.getStudentHallTickets);

// Mark hall ticket as downloaded
router.post('/download/:id', hallTicketController.markDownloaded);

// Verify QR code (Invigilator use)
router.post('/verify-qr', hallTicketController.verifyQR);

// Get seating chart for a specific hall
router.get('/seating-chart/:examId/:hallId', hallTicketController.getSeatingChart);

// Get all seating charts for an exam
router.get('/seating-chart/:examId', hallTicketController.getAllSeatingCharts);

module.exports = router;
