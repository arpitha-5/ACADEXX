const express = require('express');
const router = express.Router();

const examManagementController = require('../controllers/examManagementController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Exam management routes
router.post('/create', examManagementController.createExam);
router.post('/bulk-create', examManagementController.bulkCreateExams);
router.get('/exams', examManagementController.getAllExams);
router.get('/exam/:id', examManagementController.getStudentDetails); // Reuse for exam details
router.put('/exam/:id', examManagementController.updateExam);
router.delete('/exam/:id', examManagementController.deleteExam);

// Student management routes
router.get('/students', examManagementController.getAllStudents);
router.get('/student/:id', examManagementController.getStudentDetails);

// Dashboard
router.get('/dashboard', examManagementController.getExamDashboard);

module.exports = router;
