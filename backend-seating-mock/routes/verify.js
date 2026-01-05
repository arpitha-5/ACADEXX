const express = require('express');
const router = express.Router();

router.post('/', (req, res) => {
  const { qrCode } = req.body || {};
  if (!qrCode) return res.status(400).json({ success: false, message: 'No QR data' });
  if (qrCode === 'valid-qr-123') {
    return res.json({ success: true, message: 'Verified', studentName: 'Alice Johnson', rollNo: 'CSE001', examTitle: 'Midterm', roomCode: 'R101', seatNumber: 12 });
  }
  return res.json({ success: false, message: 'Verification failed.' });
});

module.exports = router;
