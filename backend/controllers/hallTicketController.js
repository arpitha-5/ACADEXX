const HallTicket = require('../models/HallTicket');
const User = require('../models/User');
const Exam = require('../models/Exam');
const { generateHallTicketQR, verifyQRCode } = require('../utils/qrGenerator');

/**
 * Generate hall tickets for all allocated students
 * POST /api/hallticket/generate
 * Body: { examId, allocations: [{studentId, rollNo, name, hallId, hallName, benchNumber, seatNumber}] }
 */
exports.generateHallTickets = async (req, res) => {
  try {
    const { examId, allocations } = req.body;
    
    if (!examId || !allocations || !Array.isArray(allocations)) {
      return res.status(400).json({ 
        success: false, 
        message: 'examId and allocations array required' 
      });
    }
    
    // Fetch exam details
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    
    const generatedTickets = [];
    const errors = [];
    
    // Generate hall ticket for each allocation
    for (const allocation of allocations) {
      try {
        const { studentId, rollNo, name, hallId, hallName, benchNumber, seatNumber } = allocation;
        
        // Check if hall ticket already exists
        let hallTicket = await HallTicket.findOne({ studentId, examId });
        
        if (hallTicket) {
          // Update existing hall ticket
          hallTicket.hallId = hallId;
          hallTicket.benchNumber = benchNumber;
          hallTicket.seatNumber = `${benchNumber}-${seatNumber}`;
          hallTicket.roomNumber = hallId;
          hallTicket.building = hallName;
        } else {
          // Create new hall ticket
          hallTicket = new HallTicket({
            studentId,
            examId,
            rollNo,
            studentName: name,
            examTitle: exam.title || exam.name,
            examDate: exam.date,
            startTime: exam.startTime,
            endTime: exam.endTime,
            hallId,
            roomNumber: hallId,
            building: hallName,
            seatNumber: `${benchNumber}-${seatNumber}`,
            benchNumber,
            examDetails: {
              subject: exam.subject,
              session: exam.session,
              duration: exam.duration
            }
          });
        }
        
        // Generate QR code with encrypted seating info
        const qrData = await generateHallTicketQR({
          studentId,
          examId,
          hallId,
          benchNumber,
          seatNumber
        });
        
        hallTicket.qrData = qrData.qrData;
        hallTicket.qrCodeUrl = qrData.qrCode;
        hallTicket.status = 'generated';
        hallTicket.generatedAt = new Date();
        
        await hallTicket.save();
        generatedTickets.push(hallTicket);
        
      } catch (err) {
        errors.push({ 
          studentId: allocation.studentId, 
          error: err.message 
        });
      }
    }
    
    return res.json({
      success: true,
      message: `Generated ${generatedTickets.length} hall tickets`,
      generated: generatedTickets.length,
      errors: errors.length,
      errorDetails: errors
    });
    
  } catch (err) {
    console.error('generateHallTickets error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to generate hall tickets',
      error: err.message 
    });
  }
};

/**
 * Get hall ticket for a student
 * GET /api/hallticket/student/:studentId/:examId
 */
exports.getStudentHallTicket = async (req, res) => {
  try {
    const { studentId, examId } = req.params;
    
    const hallTicket = await HallTicket.findOne({ studentId, examId })
      .populate('studentId', 'name rollNo email department semester profilePic')
      .populate('examId', 'title subject date session duration');
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        message: 'Hall ticket not found' 
      });
    }
    
    return res.json({ 
      success: true, 
      hallTicket 
    });
    
  } catch (err) {
    console.error('getStudentHallTicket error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Get all hall tickets for a student (across all exams)
 * GET /api/hallticket/student/:studentId
 */
exports.getStudentHallTickets = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const hallTickets = await HallTicket.find({ studentId })
      .populate('examId', 'title subject date session duration')
      .sort({ examDate: -1 });
    
    return res.json({ 
      success: true, 
      hallTickets 
    });
    
  } catch (err) {
    console.error('getStudentHallTickets error:', err);
    return res.status(500).json({ 
      success: false, 
      error: err.message 
    });
  }
};

/**
 * Mark hall ticket as downloaded
 * POST /api/hallticket/download/:id
 */
exports.markDownloaded = async (req, res) => {
  try {
    const hallTicket = await HallTicket.findById(req.params.id);
    
    if (!hallTicket) {
      return res.status(404).json({ success: false, message: 'Hall ticket not found' });
    }
    
    await hallTicket.markDownloaded();
    
    return res.json({ success: true, message: 'Download recorded' });
    
  } catch (err) {
    console.error('markDownloaded error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Verify QR code
 * POST /api/hallticket/verify-qr
 * Body: { qrData }
 */
exports.verifyQR = async (req, res) => {
  try {
    const { qrData } = req.body;
    
    if (!qrData) {
      return res.status(400).json({ success: false, message: 'QR data required' });
    }
    
    // Decrypt and verify QR data
    const decoded = verifyQRCode(qrData);
    
    if (!decoded) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid QR code' 
      });
    }
    
    // Find hall ticket in database
    const hallTicket = await HallTicket.findOne({
      studentId: decoded.studentId,
      examId: decoded.examId,
      qrData: qrData
    }).populate('studentId', 'name rollNo email department profilePic');
    
    if (!hallTicket) {
      return res.status(404).json({ 
        success: false, 
        message: 'Hall ticket not found in database' 
      });
    }
    
    // Verify seat matches
    const seatMatches = (
      hallTicket.hallId === decoded.hallId &&
      hallTicket.benchNumber === decoded.benchNumber
    );
    
    if (!seatMatches) {
      return res.json({
        success: false,
        verified: false,
        message: 'Seat mismatch detected',
        student: hallTicket.studentId,
        expected: {
          hall: hallTicket.hallId,
          bench: hallTicket.benchNumber,
          seat: hallTicket.seatNumber
        },
        scanned: {
          hall: decoded.hallId,
          bench: decoded.benchNumber,
          seat: decoded.seatNumber
        }
      });
    }
    
    // Mark as verified
    await hallTicket.markVerified(req.user?.id);
    
    return res.json({
      success: true,
      verified: true,
      message: 'QR code verified successfully',
      student: hallTicket.studentId,
      seat: {
        hall: hallTicket.hallId,
        bench: hallTicket.benchNumber,
        seat: hallTicket.seatNumber
      }
    });
    
  } catch (err) {
    console.error('verifyQR error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Get seating chart for an exam hall
 * GET /api/hallticket/seating-chart/:examId/:hallId
 */
exports.getSeatingChart = async (req, res) => {
  try {
    const { examId, hallId } = req.params;
    
    const hallTickets = await HallTicket.find({ examId, hallId })
      .populate('studentId', 'name rollNo department semester profilePic')
      .sort({ benchNumber: 1, seatNumber: 1 });
    
    // Group by bench
    const benches = {};
    hallTickets.forEach(ticket => {
      if (!benches[ticket.benchNumber]) {
        benches[ticket.benchNumber] = [];
      }
      benches[ticket.benchNumber].push({
        seatNumber: ticket.seatNumber,
        student: ticket.studentId,
        rollNo: ticket.rollNo,
        status: ticket.status,
        verifiedAt: ticket.verifiedAt
      });
    });
    
    return res.json({
      success: true,
      hallId,
      examId,
      totalSeats: hallTickets.length,
      benches,
      students: hallTickets
    });
    
  } catch (err) {
    console.error('getSeatingChart error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Get all seating charts for an exam (all halls)
 * GET /api/hallticket/seating-chart/:examId
 */
exports.getAllSeatingCharts = async (req, res) => {
  try {
    const { examId } = req.params;
    
    const hallTickets = await HallTicket.find({ examId })
      .populate('studentId', 'name rollNo department semester profilePic')
      .sort({ hallId: 1, benchNumber: 1, seatNumber: 1 });
    
    // Group by hall
    const halls = {};
    hallTickets.forEach(ticket => {
      if (!halls[ticket.hallId]) {
        halls[ticket.hallId] = {
          hallId: ticket.hallId,
          hallName: ticket.building,
          students: [],
          benches: {}
        };
      }
      
      halls[ticket.hallId].students.push(ticket);
      
      if (!halls[ticket.hallId].benches[ticket.benchNumber]) {
        halls[ticket.hallId].benches[ticket.benchNumber] = [];
      }
      
      halls[ticket.hallId].benches[ticket.benchNumber].push({
        seatNumber: ticket.seatNumber,
        student: ticket.studentId,
        rollNo: ticket.rollNo,
        status: ticket.status
      });
    });
    
    return res.json({
      success: true,
      examId,
      totalStudents: hallTickets.length,
      totalHalls: Object.keys(halls).length,
      halls: Object.values(halls)
    });
    
  } catch (err) {
    console.error('getAllSeatingCharts error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

module.exports = exports;
