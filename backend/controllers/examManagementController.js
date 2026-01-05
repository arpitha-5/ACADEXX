const Exam = require('../models/Exam');
const User = require('../models/User');
const { sendExamTimetableNotification } = require('../utils/emailService');

/**
 * Create a new exam with full course details
 * POST /api/exam-management/create
 */
exports.createExam = async (req, res) => {
  try {
    const {
      title,
      subject,
      courseCode,
      courseName,
      semester,
      department,
      branch,
      date,
      startTime,
      endTime,
      duration,
      session,
      totalMarks,
      maxMarks,
      instructions
    } = req.body;

    // Validation
    if (!title || !courseCode || !date || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'Required fields: title, courseCode, date, startTime'
      });
    }

    // Create exam
    const exam = new Exam({
      title,
      subject: subject || courseName,
      course: courseName,
      courseCode,
      courseName,
      semester,
      department: department || branch,
      date,
      examDate: new Date(date),
      startTime,
      endTime,
      time: `${startTime} - ${endTime}`,
      duration: duration || 180, // Default 3 hours
      session: session || (startTime.includes('AM') || parseInt(startTime) < 12 ? 'FN' : 'AN'),
      totalMarks: totalMarks || maxMarks || 100,
      instructions,
      createdBy: req.user?.id
    });

    await exam.save();

    // Send notification to students if exam is within 30 days
    const examDate = new Date(date);
    const today = new Date();
    const daysUntilExam = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));

    if (daysUntilExam > 0 && daysUntilExam <= 30) {
      // Fetch students from the same department/semester
      const students = await User.find({
        roles: 'student',
        ...(department && { department }),
        ...(semester && { semester })
      }).select('name email rollNo');

      // Send notification (async, don't wait)
      sendExamTimetableNotification(students, [exam]).catch(err => {
        console.error('Failed to send exam notification:', err);
      });

      // Emit socket event
      const io = req.app.get('io');
      if (io) {
        io.emit('exam-created', {
          exam: {
            _id: exam._id,
            title: exam.title,
            courseCode: exam.courseCode,
            date: exam.date,
            startTime: exam.startTime
          }
        });
      }
    }

    return res.json({
      success: true,
      message: 'Exam created successfully',
      exam
    });
  } catch (err) {
    console.error('createExam error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to create exam',
      error: err.message
    });
  }
};

/**
 * Bulk create exams (for timetable upload)
 * POST /api/exam-management/bulk-create
 */
exports.bulkCreateExams = async (req, res) => {
  try {
    const { exams } = req.body;

    if (!exams || !Array.isArray(exams)) {
      return res.status(400).json({
        success: false,
        message: 'exams array required'
      });
    }

    const createdExams = [];
    const errors = [];

    for (const examData of exams) {
      try {
        const exam = new Exam({
          ...examData,
          examDate: new Date(examData.date),
          time: `${examData.startTime} - ${examData.endTime}`,
          session: examData.session || (examData.startTime.includes('AM') ? 'FN' : 'AN'),
          duration: examData.duration || 180,
          totalMarks: examData.totalMarks || examData.maxMarks || 100,
          createdBy: req.user?.id
        });

        await exam.save();
        createdExams.push(exam);
      } catch (err) {
        errors.push({
          exam: examData.title || examData.courseCode,
          error: err.message
        });
      }
    }

    // Send bulk notification to students
    if (createdExams.length > 0) {
      const students = await User.find({ roles: 'student' }).select('name email rollNo');
      sendExamTimetableNotification(students, createdExams).catch(err => {
        console.error('Failed to send bulk notification:', err);
      });
    }

    return res.json({
      success: true,
      message: `Created ${createdExams.length} exams`,
      created: createdExams.length,
      errors: errors.length,
      exams: createdExams,
      errorDetails: errors
    });
  } catch (err) {
    console.error('bulkCreateExams error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Get all exams with filtering
 * GET /api/exam-management/exams
 */
exports.getAllExams = async (req, res) => {
  try {
    const { department, semester, upcoming } = req.query;

    const filter = {};
    if (department) filter.department = department;
    if (semester) filter.semester = semester;
    
    if (upcoming === 'true') {
      filter.examDate = { $gte: new Date() };
    }

    const exams = await Exam.find(filter)
      .populate('createdBy', 'name email')
      .sort({ examDate: 1, startTime: 1 });

    return res.json({
      success: true,
      count: exams.length,
      exams
    });
  } catch (err) {
    console.error('getAllExams error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Get all registered students with details
 * GET /api/exam-management/students
 */
exports.getAllStudents = async (req, res) => {
  try {
    const { department, semester, search } = req.query;

    const filter = { roles: 'student' };
    if (department) filter.department = department;
    if (semester) filter.semester = semester;
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const students = await User.find(filter)
      .select('name email rollNo department semester class className attendance gpa credits profilePic dob')
      .sort({ rollNo: 1 });

    // Calculate statistics
    const stats = {
      total: students.length,
      byDepartment: {},
      bySemester: {},
      averageAttendance: 0
    };

    students.forEach(student => {
      // Department stats
      if (student.department) {
        stats.byDepartment[student.department] = (stats.byDepartment[student.department] || 0) + 1;
      }
      
      // Semester stats
      if (student.semester) {
        stats.bySemester[student.semester] = (stats.bySemester[student.semester] || 0) + 1;
      }
      
      // Average attendance
      stats.averageAttendance += student.attendance || 0;
    });

    if (students.length > 0) {
      stats.averageAttendance = (stats.averageAttendance / students.length).toFixed(2);
    }

    return res.json({
      success: true,
      count: students.length,
      students,
      statistics: stats
    });
  } catch (err) {
    console.error('getAllStudents error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Get student details by ID
 * GET /api/exam-management/student/:id
 */
exports.getStudentDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await User.findById(id)
      .select('-passwordHash');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get student's exams and hall tickets
    const HallTicket = require('../models/HallTicket');
    const hallTickets = await HallTicket.find({ studentId: id })
      .populate('examId', 'title courseCode date startTime')
      .sort({ examDate: -1 });

    return res.json({
      success: true,
      student,
      hallTickets,
      totalExams: hallTickets.length
    });
  } catch (err) {
    console.error('getStudentDetails error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Update exam details
 * PUT /api/exam-management/exam/:id
 */
exports.updateExam = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Update examDate if date is changed
    if (updates.date) {
      updates.examDate = new Date(updates.date);
    }

    // Update time string if start/end time changed
    if (updates.startTime || updates.endTime) {
      const exam = await Exam.findById(id);
      updates.time = `${updates.startTime || exam.startTime} - ${updates.endTime || exam.endTime}`;
    }

    const exam = await Exam.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    return res.json({
      success: true,
      message: 'Exam updated successfully',
      exam
    });
  } catch (err) {
    console.error('updateExam error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Delete exam
 * DELETE /api/exam-management/exam/:id
 */
exports.deleteExam = async (req, res) => {
  try {
    const { id } = req.params;

    const exam = await Exam.findByIdAndDelete(id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    return res.json({
      success: true,
      message: 'Exam deleted successfully'
    });
  } catch (err) {
    console.error('deleteExam error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

/**
 * Get exam statistics and dashboard data
 * GET /api/exam-management/dashboard
 */
exports.getExamDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get counts
    const totalExams = await Exam.countDocuments();
    const upcomingExams = await Exam.countDocuments({ examDate: { $gte: today } });
    const totalStudents = await User.countDocuments({ roles: 'student' });
    
    const HallTicket = require('../models/HallTicket');
    const hallTicketsGenerated = await HallTicket.countDocuments();

    // Get recent exams
    const recentExams = await Exam.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title courseCode date startTime department semester');

    // Get upcoming exams
    const nextExams = await Exam.find({ examDate: { $gte: today } })
      .sort({ examDate: 1 })
      .limit(5)
      .select('title courseCode date startTime department semester');

    return res.json({
      success: true,
      statistics: {
        totalExams,
        upcomingExams,
        totalStudents,
        hallTicketsGenerated
      },
      recentExams,
      nextExams
    });
  } catch (err) {
    console.error('getExamDashboard error:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

module.exports = exports;
