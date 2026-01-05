const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Course = require('../models/Course');
const Note = require('../models/Note');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const LiveClass = require('../models/LiveClass');
const Exam = require('../models/Exam');

// storage for notes/assignments
const notesDir = path.join(__dirname, '..', 'uploads', 'notes');
if (!fs.existsSync(notesDir)) fs.mkdirSync(notesDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, notesDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// GET /api/faculty/courses
exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.find({ faculty: req.user.id }).populate('students', 'name email');
    res.json(courses);
  } catch (err) {
    console.error(err); res.status(500).json({ error: err.message });
  }
};

// POST /api/faculty/courses
exports.createCourse = async (req, res) => {
  try {
    const { title, branch, year, section } = req.body;
    const course = await Course.create({ title, branch, year, section, faculty: req.user.id });
    res.json(course);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/notes (multipart)
// Note: multer middleware is applied at the route level (routes/faculty.js).
exports.uploadNotes = async (req, res) => {
  try {
    const { title, courseId, unit } = req.body;
    const fileUrl = req.file ? `/uploads/notes/${req.file.filename}` : null;
    const note = await Note.create({ title, course: courseId, uploadedBy: req.user.id, fileUrl, unit });

    // notify enrolled students
    const course = await Course.findById(courseId).populate('students');
    if (course && course.students && course.students.length) {
      const notifications = course.students.map(s => ({ userId: s._id, type: 'NOTE_UPLOADED', title: 'New notes', message: `New notes uploaded: ${title}`, meta: { courseId } }));
      await Notification.insertMany(notifications);
      // emit via io if available
      const io = req.app.get('io');
      if (io) {
        course.students.forEach(s => io.to(`user:${s._id}`).emit('notification:new', { type: 'NOTE_UPLOADED', message: `New notes uploaded: ${title}`, meta: { courseId } }));
      }
    }

    res.json(note);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/assignments
exports.createAssignment = async (req, res) => {
  try {
    const { title, description, courseId, dueDate } = req.body;
    const a = await Assignment.create({ title, description, course: courseId, createdBy: req.user.id, dueDate });
    // notify students
    const course = await Course.findById(courseId).populate('students');
    if (course) {
      const notifs = course.students.map(s => ({ userId: s._id, type: 'ASSIGNMENT_CREATED', title: 'New assignment', message: `New assignment: ${title}`, meta: { assignmentId: a._id, courseId } }));
      await Notification.insertMany(notifs);
      const io = req.app.get('io');
      if (io) course.students.forEach(s => io.to(`user:${s._id}`).emit('notification:new', { type: 'ASSIGNMENT_CREATED', message: `New assignment: ${title}`, meta: { assignmentId: a._id } }));
    }
    res.json(a);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/assignments/:id/grade
exports.gradeSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { grade, feedback } = req.body;
    const sub = await Submission.findByIdAndUpdate(submissionId, { grade, feedback, gradedBy: req.user.id }, { new: true }).populate('student');
    if (sub) {
      await Notification.create({ userId: sub.student._id, type: 'ASSIGNMENT_GRADED', title: 'Assignment graded', message: `Your assignment was graded: ${grade}`, meta: { submissionId: sub._id } });
      const io = req.app.get('io'); if (io) io.to(`user:${sub.student._id}`).emit('notification:new', { type: 'ASSIGNMENT_GRADED', message: `Your assignment was graded: ${grade}`, meta: { submissionId: sub._id } });
    }
    res.json(sub);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/announcements
exports.postAnnouncement = async (req, res) => {
  try {
    const { title, message, courseId } = req.body;
    const ann = await Announcement.create({ title, message, postedBy: req.user.id, course: courseId });
    // notify students
    const course = await Course.findById(courseId).populate('students');
    if (course) {
      const notifs = course.students.map(s => ({ userId: s._id, type: 'ANNOUNCEMENT', title, message, meta: { courseId } }));
      await Notification.insertMany(notifs);
      const io = req.app.get('io'); if (io) course.students.forEach(s => io.to(`user:${s._id}`).emit('notification:new', { type: 'ANNOUNCEMENT', title, message, meta: { courseId } }));
    }
    res.json(ann);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/attendance/mark
exports.markAttendance = async (req, res) => {
  try {
    const { courseId, date, present } = req.body; // present: [studentIds]
    const d = date ? new Date(date) : new Date();
    let att = await Attendance.findOneAndUpdate({ course: courseId, date: d }, { course: courseId, date: d, present, markedBy: req.user.id }, { upsert: true, new: true });

    // notify each student
    const io = req.app.get('io');
    for (const sid of present || []) {
      await Notification.create({ userId: sid, type: 'ATTENDANCE_MARKED', title: 'Attendance', message: `Marked present for ${d.toDateString()}`, meta: { courseId } });
      if (io) io.to(`user:${sid}`).emit('notification:new', { type: 'ATTENDANCE_MARKED', message: `Marked present for ${d.toDateString()}`, meta: { courseId } });
    }

    res.json(att);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/dashboard
exports.getDashboard = async (req, res) => {
  try {
    const courses = await Course.find({ faculty: req.user.id }).populate('students');
    const notes = await Note.find({ uploadedBy: req.user.id }).limit(20);
    const assignments = await Assignment.find({ createdBy: req.user.id }).limit(20);
    const announcements = await Announcement.find({ postedBy: req.user.id }).limit(10);
    res.json({ courses, notes, assignments, announcements });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// Simple endpoints placeholders for ML & certificates
exports.performanceSummary = async (req, res) => {
  try {
    // placeholder: return empty summary
    res.json({ avgFinalGrade: 0, atRisk: [], correlations: [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

exports.predictStudent = async (req, res) => {
  try {
    const { studentId } = req.params;
    // placeholder risk score
    res.json({ studentId, riskScore: 0.2 });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/students/performance
exports.studentsPerformance = async (req, res) => {
  try {
    // return demo series for recharts
    const data = [
      { name: 'Math', score: 72 },
      { name: 'Physics', score: 65 },
      { name: 'Chemistry', score: 78 },
      { name: 'CS', score: 82 }
    ];
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/faculty/analytics/overview
exports.analyticsOverview = async (req, res) => {
  try {
    res.json({ completionRate: 71, avgGpa: 7.2, atRiskCount: 3 });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// --- Live classes endpoints ---
// GET /api/faculty/live-classes
exports.getLiveClasses = async (req, res) => {
  try {
    const items = await LiveClass.find({ faculty: req.user.id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/live-classes
exports.createLiveClass = async (req, res) => {
  try {
    const { subject, courseCode, section, platform, meetLink, time, duration } = req.body;
    const lc = await LiveClass.create({ subject, courseCode, section, platform, meetLink, time, duration, faculty: req.user.id });
    res.json(lc);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// PUT /api/faculty/live-classes/:id
exports.updateLiveClass = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const lc = await LiveClass.findOneAndUpdate({ _id: id, faculty: req.user.id }, updates, { new: true });
    res.json(lc);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// DELETE /api/faculty/live-classes/:id
exports.deleteLiveClass = async (req, res) => {
  try {
    const { id } = req.params;
    await LiveClass.findOneAndDelete({ _id: id, faculty: req.user.id });
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/live-classes/:id/share
// Shares the class link with students enrolled in the matching course (by code+section)
exports.shareLiveClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const lc = await LiveClass.findById(id);
    if (!lc) return res.status(404).json({ error: 'Live class not found' });

    // Try to locate a matching course by code+section and faculty
    const course = await Course.findOne({ code: lc.courseCode, section: lc.section, facultyId: req.user.id }).populate('students');

    const recipients = (course && course.students) ? course.students : [];

    const notifs = recipients.map(s => ({
      userId: s._id,
      type: 'LIVE_CLASS_LINK',
      title: 'Live class link',
      message: message || `Join live class: ${lc.subject}`,
      meta: { liveClassId: lc._id, meetLink: lc.meetLink }
    }));

    if (notifs.length) await Notification.insertMany(notifs);

    const io = req.app.get('io');
    if (io && recipients.length) {
      recipients.forEach(s => io.to(`user:${s._id}`).emit('notification:new', {
        type: 'LIVE_CLASS_LINK',
        title: 'Live class link',
        message: message || `Join live class: ${lc.subject}`,
        meta: { liveClassId: lc._id, meetLink: lc.meetLink }
      }));
    }

    res.json({ success: true, sent: recipients.length });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// --- Exams CRUD ---
// GET /api/faculty/exams
exports.getExams = async (req, res) => {
  try {
    const items = await Exam.find({ faculty: req.user.id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// POST /api/faculty/exams
exports.createExam = async (req, res) => {
  try {
    const data = { ...req.body, faculty: req.user.id };
    const exam = await Exam.create(data);
    res.json(exam);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// PUT /api/faculty/exams/:id
exports.updateExam = async (req, res) => {
  try {
    const { id } = req.params;
    const exam = await Exam.findOneAndUpdate({ _id: id, faculty: req.user.id }, req.body, { new: true });
    res.json(exam);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};

// DELETE /api/faculty/exams/:id
exports.deleteExam = async (req, res) => {
  try {
    const { id } = req.params;
    await Exam.findOneAndDelete({ _id: id, faculty: req.user.id });
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
};
