const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const role = require('../middleware/roleMiddleware');
const upload = require('../middleware/upload');
const faculty = require('../controllers/facultyController');

// Protect all faculty routes by auth and faculty role (admins allowed too)
router.use(auth);
router.use(role(['faculty', 'admin']));

router.get('/courses', faculty.getCourses);
router.post('/courses', faculty.createCourse);
router.post('/notes', upload.single('file'), faculty.uploadNotes);
router.post('/assignments', faculty.createAssignment);
router.post('/assignments/:id/grade', faculty.gradeSubmission);
router.post('/announcements', faculty.postAnnouncement);
router.post('/attendance/mark', faculty.markAttendance);
router.get('/live-classes', faculty.getLiveClasses);
router.post('/live-classes', faculty.createLiveClass);
router.put('/live-classes/:id', faculty.updateLiveClass);
router.delete('/live-classes/:id', faculty.deleteLiveClass);
router.post('/live-classes/:id/share', faculty.shareLiveClass);
router.get('/dashboard', faculty.getDashboard);

// Analytics / ML endpoints
router.get('/performance/summary', faculty.performanceSummary);
router.get('/performance/predict/:studentId', faculty.predictStudent);
router.get('/students/performance', faculty.studentsPerformance);
router.get('/analytics/overview', faculty.analyticsOverview);
// Exams CRUD
router.get('/exams', faculty.getExams);
router.post('/exams', faculty.createExam);
router.put('/exams/:id', faculty.updateExam);
router.delete('/exams/:id', faculty.deleteExam);

module.exports = router;
