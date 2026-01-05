const express = require('express');
const router = express.Router();
const { students, rooms } = require('../data');

// /api/seating/summary
router.get('/summary', (req, res) => {
  const totalExams = 2;
  const totalRooms = rooms.length;
  const allocatedStudents = 0;
  const nextExamDate = (new Date(Date.now() + 1000*60*60*24*7)).toISOString();
  return res.json({ totalExams, totalRooms, allocatedStudents, nextExamDate });
});

// POST /api/seating/allocate
// Simple allocation: fill rooms sequentially with students
router.post('/allocate', (req, res) => {
  const { examId } = req.body || {};
  const allStudents = students.slice();
  const resultRooms = rooms.map((r) => {
    const cols = parseInt(r.cols || 8, 10);
    const rows = parseInt(r.rows || Math.ceil((r.capacity|| (cols*6))/cols), 10);
    const capacity = rows * cols;
    const seats = [];
    for (let i = 0; i < capacity; i++) {
      const s = allStudents.shift();
      seats.push({ rollNo: s ? s.rollNo : null });
    }
    return { roomCode: r.roomCode, cols, rows, seats };
  });

  return res.json({ rooms: resultRooms, examId });
});

module.exports = router;
