const User = require('../models/User');
const Course = require('../models/Course');
const Event = require('../models/Event');
const Exam = require('../models/Exam');
const HallTicket = require('../models/HallTicket');
const Notification = require('../models/Notification');
const SeatingAllocation = require('../models/SeatingAllocation');
const Performance = require('../models/Performance');
const Assignment = require('../models/Assignment');
const CommunityPost = require('../models/CommunityPost');

// Get Student Progress (Gamification: Streak, XP, Level, Badges)
exports.getProgress = async (req, res) => {
  try {
    const student = await User.findById(req.user.id).select('streak xp level badges leaderboardPoints');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Calculate level based on XP
    let level = 'Bronze Scholar';
    if (student.xp >= 1000) level = 'Platinum Scholar';
    else if (student.xp >= 500) level = 'Gold Scholar';
    else if (student.xp >= 250) level = 'Silver Scholar';

    res.json({
      streak: student.streak || 0,
      xp: student.xp || 0,
      level: student.level || level,
      badges: student.badges || [],
      points: student.leaderboardPoints || 0
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching progress", error: err.message });
  }
};

// Get Student Dashboard Summary
exports.getDashboard = async (req, res) => {
  try {
    const student = await User.findById(req.user.id).select('-passwordHash');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const dashboard = {
      name: student.name,
      rollNo: student.rollNo,
      branch: student.department,
      year: student.class,
      attendance: student.attendance || 0,
      credits: student.credits || 0,
      gpa: student.gpa || 0
    };

    res.json(dashboard);
  } catch (err) {
    res.status(500).json({ message: "Error fetching dashboard", error: err.message });
  }
};

// Get Upcoming Exams
exports.getUpcomingExams = async (req, res) => {
  try {
    const exams = await Exam.find({
      date: { $gte: new Date() }
    })
    .populate('course', 'name code')
    .sort({ date: 1 })
    .limit(5);

    const formattedExams = exams.map(exam => {
      const daysLeft = Math.ceil((new Date(exam.date) - new Date()) / (1000 * 60 * 60 * 24));
      return {
        id: exam._id,
        name: exam.name,
        course: exam.course?.name || 'N/A',
        date: exam.date,
        daysLeft
      };
    });

    res.json(formattedExams);
  } catch (err) {
    res.status(500).json({ message: "Error fetching exams", error: err.message });
  }
};

// Get Assignments
exports.getAssignments = async (req, res) => {
  try {
    const assignments = await Assignment.find({
      dueDate: { $gte: new Date() }
    })
    .populate('course', 'name code')
    .sort({ dueDate: 1 })
    .limit(5);

    const formattedAssignments = assignments.map(assignment => {
      const submission = assignment.submissions.find(s => s.student.toString() === req.user.id);
      return {
        id: assignment._id,
        title: assignment.title,
        subject: assignment.course?.name || 'N/A',
        dueDate: assignment.dueDate,
        submitted: !!submission
      };
    });

    res.json(formattedAssignments);
  } catch (err) {
    res.status(500).json({ message: "Error fetching assignments", error: err.message });
  }
};

// Get Performance with ML Insights
exports.getPerformance = async (req, res) => {
  try {
    const student = await User.findById(req.user.id);
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    let performance = await Performance.findOne({ student: req.user.id });

    if (!performance) {
      // Create initial performance record with ML prediction
      const attendance = student.attendance || 75;
      const gpa = student.gpa || 7.0;
      
      // Simple ML prediction: predictedG3 = (attendance/10) + (gpa * 1.5)
      const predictedG3 = (attendance / 10) + (gpa * 1.5);
      
      // Determine risk level
      let risk_level = 'LOW';
      if (attendance < 75 || gpa < 6.0) {
        risk_level = 'HIGH';
      } else if (attendance < 85 || gpa < 7.5) {
        risk_level = 'MEDIUM';
      }

      // Generate recommendation
      let recommendation = '';
      if (risk_level === 'HIGH') {
        recommendation = 'Focus on improving attendance and academic performance. Schedule meetings with faculty advisors.';
      } else if (risk_level === 'MEDIUM') {
        recommendation = 'Maintain current performance. Consider extra study sessions for challenging subjects.';
      } else {
        recommendation = 'Excellent performance! Keep up the good work and consider peer mentoring opportunities.';
      }

      performance = new Performance({
        student: req.user.id,
        studyTime: 0,
        failures: 0,
        absences: Math.round((100 - attendance) * 0.5),
        G1: Math.round(gpa * 2),
        G2: Math.round(gpa * 2),
        predictedG3: Math.round(predictedG3 * 2),
        risk_level,
        recommendation
      });

      await performance.save();
    }

    res.json({
      predictedGrade: performance.predictedG3,
      riskLevel: performance.risk_level,
      recommendation: performance.recommendation
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching performance", error: err.message });
  }
};

// Get Notifications
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      user: req.user.id
    })
    .sort({ createdAt: -1 })
    .limit(10);

    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: "Error fetching notifications", error: err.message });
  }
};

// Get Hall Ticket
exports.getHallTicket = async (req, res) => {
  try {
    const hallTicket = await HallTicket.findOne({
      student: req.user.id,
      isActive: true
    }).populate('exam', 'name date duration');

    if (!hallTicket) {
      return res.status(404).json({ message: "No active hall ticket found" });
    }

    const student = await User.findById(req.user.id).select('name rollNo department class');

    res.json({
      ...hallTicket.toObject(),
      studentName: student.name,
      rollNo: student.rollNo,
      branch: student.department,
      year: student.class
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching hall ticket", error: err.message });
  }
};

// Get Seating Allocation
exports.getSeating = async (req, res) => {
  try {
    const seating = await SeatingAllocation.findOne({
      student: req.user.id
    })
    .populate('exam', 'name date')
    .sort({ createdAt: -1 });

    if (!seating) {
      return res.status(404).json({ message: "No seating allocation found" });
    }

    res.json({
      examName: seating.exam?.name || 'N/A',
      room: seating.room,
      seat: seating.seatNumber,
      date: seating.exam?.date
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching seating", error: err.message });
  }
};

// Get Leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const currentStudent = await User.findById(req.user.id);
    
    const topStudents = await User.find({
      roles: 'student',
      leaderboardPoints: { $exists: true }
    })
    .select('name rollNo leaderboardPoints badges')
    .sort({ leaderboardPoints: -1 })
    .limit(10);

    const formattedLeaderboard = topStudents.map((student, index) => ({
      rank: index + 1,
      name: student.name,
      rollNo: student.rollNo,
      points: student.leaderboardPoints || 0,
      badges: student.badges || []
    }));

    // Find current student's rank
    const allStudents = await User.find({ roles: 'student' })
      .select('leaderboardPoints')
      .sort({ leaderboardPoints: -1 });
    
    const studentRank = allStudents.findIndex(s => s._id.toString() === req.user.id) + 1;

    res.json({
      leaderboard: formattedLeaderboard,
      myRank: studentRank,
      myPoints: currentStudent.leaderboardPoints || 0,
      myBadges: currentStudent.badges || []
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching leaderboard", error: err.message });
  }
};

// Get AI Study Plan
exports.getStudyPlan = async (req, res) => {
  try {
    const student = await User.findById(req.user.id);
    const courses = await Course.find({ students: req.user.id });

    // AI-generated study schedule based on performance
    const schedule = {
      Monday: courses[0] ? `${courses[0].name} - 2 hours` : 'Free study',
      Tuesday: courses[1] ? `${courses[1].name} - 2 hours` : 'Free study',
      Wednesday: courses[2] ? `${courses[2].name} - 2 hours` : 'Free study',
      Thursday: 'Revision - 3 hours',
      Friday: 'Practice tests - 2 hours',
      Saturday: 'Project work - 4 hours',
      Sunday: 'Rest & light reading - 1 hour'
    };

    res.json({ schedule });
  } catch (err) {
    res.status(500).json({ message: "Error generating study plan", error: err.message });
  }
};

// Get Student Courses
exports.getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({
      students: req.user.id
    }).select('name code credits instructor');
    if (!courses || courses.length === 0) {
      // In development, return sample courses so frontend has content
      if (process.env.NODE_ENV !== 'production') {
        const sample = [
          { id: 'c_dev_1', name: 'Intro to Algorithms', code: 'CS101', credits: 4, instructor: 'Prof. Ada', progress: 12, videos: [{title:'Sorting'}, {title:'Searching'}], quizzes: [{_id:'q_dev_1'}] },
          { id: 'c_dev_2', name: 'Database Systems', code: 'CS202', credits: 3, instructor: 'Prof. Edgar', progress: 34, videos: [{title:'SQL Basics'}], quizzes: [{_id:'q_dev_2'}] },
        ];
        return res.json(sample);
      }

      return res.json([]);
    }

    const formattedCourses = courses.map(course => ({
      id: course._id,
      name: course.name,
      code: course.code,
      credits: course.credits,
      instructor: course.instructor,
      progress: Math.floor(Math.random() * 100) // Placeholder for actual progress tracking
    }));

    res.json(formattedCourses);
  } catch (err) {
    res.status(500).json({ message: "Error fetching courses", error: err.message });
  }
};

// Get Student Profile
exports.getProfile = async (req, res) => {
  try {
    console.log('=== BACKEND: Get Profile Request ===');
    console.log('User ID:', req.user.id);
    
    const student = await User.findById(req.user.id).select('-passwordHash');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    
    console.log('=== BACKEND: Profile Retrieved ===');
    console.log('Student:', student.name, student.email);
    
    // Format response to match frontend expectations
    const response = {
      _id: student._id,
      name: student.name,
      email: student.email,
      rollNo: student.rollNo || '',
      branch: student.department || '',
      semester: student.semester || '',
      year: student.class || '',
      class: student.className || '',
      profilePicture: student.profilePic || '',
      profilePic: student.profilePic || '',
      eligibilityStatus: student.eligibilityStatus || 'ELIGIBLE',
      attendance: student.attendance || 75,
      credits: student.credits || 0,
      gpa: student.gpa || 0
    };
    
    res.json(response);
  } catch (err) {
    console.error('=== BACKEND: Get Profile Error ===', err);
    res.status(500).json({ message: "Error fetching profile", error: err.message });
  }
};

// Update Profile
// Get Single Course by ID
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate('instructor', 'name email')
      .select('name code credits instructor department semester description');

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Calculate progress (placeholder - you can enhance this)
    const progress = Math.floor(Math.random() * 100);

    res.json({
      _id: course._id,
      name: course.name,
      code: course.code,
      credits: course.credits,
      faculty: course.instructor?.name || 'TBA',
      department: course.department || 'Computer Science',
      semester: course.semester || 'Current',
      description: course.description || 'Course description coming soon.',
      progress
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching course", error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { 
      name, 
      email,
      rollNo, 
      branch, 
      semester, 
      year, 
      class: className,
      profilePic,
      profilePicture 
    } = req.body;
    
    console.log('=== BACKEND: Update Profile Request ===');
    console.log('Request body:', req.body);
    
    const updateData = {};
    
    // Update all provided fields
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (rollNo) updateData.rollNo = rollNo;
    if (branch) updateData.department = branch; // Map branch to department field
    if (semester) updateData.semester = semester;
    if (year) updateData.class = year; // Map year to class field
    if (className) updateData.className = className;
    
    // Handle profile picture (support both profilePic and profilePicture)
    if (profilePic) updateData.profilePic = profilePic;
    if (profilePicture) updateData.profilePic = profilePicture;
    
    console.log('Update data:', updateData);

    const student = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    
    console.log('=== BACKEND: Profile Updated Successfully ===');
    console.log('Updated student:', student.name, student.email);

    // Format response to match frontend expectations
    const response = {
      _id: student._id,
      name: student.name,
      email: student.email,
      rollNo: student.rollNo,
      branch: student.department,
      semester: student.semester,
      year: student.class,
      class: student.className,
      profilePicture: student.profilePic,
      profilePic: student.profilePic
    };
    
    res.json(response);
  } catch (err) {
    console.error('=== BACKEND: Profile Update Error ===', err);
    res.status(500).json({ message: "Error updating profile", error: err.message });
  }
};
