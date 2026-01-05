const mongoose = require('mongoose');

const LiveClassSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  courseCode: { type: String },
  section: { type: String },
  platform: { type: String, default: 'Google Meet' },
  meetLink: { type: String },
  time: { type: String }, // storing time as HH:MM or ISO as needed by frontend
  duration: { type: String },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('LiveClass', LiveClassSchema);
