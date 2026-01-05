const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Dashboard endpoints
router.get('/dashboard', studentController.getDashboard);
router.get('/progress', studentController.getProgress);
router.get('/exams/upcoming', studentController.getUpcomingExams);
router.get('/assignments', studentController.getAssignments);
router.get('/performance', studentController.getPerformance);
router.get('/notifications', studentController.getNotifications);
router.get('/hallticket', studentController.getHallTicket);
router.get('/seating', studentController.getSeating);
router.get('/leaderboard', studentController.getLeaderboard);
router.get('/studyplan', studentController.getStudyPlan);
router.get('/courses', studentController.getMyCourses);
router.get('/courses/:courseId', studentController.getCourseById);

// Profile routes
router.get('/profile', studentController.getProfile);
router.put('/profile', studentController.updateProfile);

module.exports = router;
