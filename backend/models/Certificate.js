const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' },
  certificateType: { 
    type: String, 
    enum: ['course_completion', 'quiz_pass', 'event_participation', 'achievement'],
    default: 'course_completion'
  },
  title: { type: String, required: true },
  description: String,
  score: Number,
  grade: String,
  qrCode: String, // QR code for verification
  certificateNumber: { type: String, unique: true },
  issuedDate: { type: Date, default: Date.now },
  pdfUrl: String,
  isVerified: { type: Boolean, default: true }
}, { timestamps: true });

// Generate unique certificate number
certificateSchema.pre('save', async function(next) {
  if (!this.certificateNumber) {
    const count = await mongoose.model('Certificate').countDocuments();
    this.certificateNumber = `LB${new Date().getFullYear()}${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Certificate', certificateSchema);
