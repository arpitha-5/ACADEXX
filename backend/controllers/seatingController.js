// controllers/seatingController.js

const fs = require('fs');
const path = require('path');
const mail = require('../utils/mail');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SEATING_FILE = path.join(DATA_DIR, 'seatings.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

exports.getDashboard = async (req, res) => {
  try {
    res.json({
      message: "Welcome to Seating Manager Dashboard",
      user: req.user,
      data: {
        seatings: [],
        allocations: [],
        reports: []
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching dashboard", error: err.message });
  }
};

// Save seating data (overwrites)
exports.saveSeating = async (req, res) => {
  try {
    const seating = req.body.seating;
    if (!seating) return res.status(400).json({ message: 'seating required' });
    fs.writeFileSync(SEATING_FILE, JSON.stringify(seating, null, 2), 'utf8');
    // Return the file path and size as a small diagnostic to aid debugging in dev
    let size = null;
    try { size = fs.statSync(SEATING_FILE).size; } catch (e) { size = null; }
    return res.json({ success: true, path: SEATING_FILE, size });
  } catch (err) {
    console.error('saveSeating error', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Load seating data
exports.loadSeating = async (req, res) => {
  try {
    if (!fs.existsSync(SEATING_FILE)) return res.json({ seating: null });
    const data = fs.readFileSync(SEATING_FILE, 'utf8');
    const seating = JSON.parse(data);
    return res.json({ seating });
  } catch (err) {
    console.error('loadSeating error', err);
    return res.status(500).json({ seating: null, error: err.message });
  }
};

// Send hall ticket email to a student
exports.sendHallTicketEmail = async (req, res) => {
  try {
    const { email, name, exam, date, room, seat } = req.body;
    if (!email || !name || !exam) return res.status(400).json({ message: 'email,name,exam required' });
    // sendHallTicketEmail may throw; capture and return result helpful for dev
    try {
      const result = await mail.sendHallTicketEmail(email, name, exam, date || new Date(), { room, seat });
      return res.json({ success: true, result });
    } catch (mailErr) {
      console.warn('mail send failed (dev):', mailErr?.message || mailErr);
      // Return success:false and the error message but do not crash
      return res.status(502).json({ success: false, error: mailErr?.message || String(mailErr) });
    }
  } catch (err) {
    console.error('sendHallTicketEmail error', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
