const mongoose = require('mongoose');

const seatingAllocationSchema = new mongoose.Schema({
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rollNo: { type: String, required: true },
  studentName: String,
  roomNumber: String,
  building: String,
  floor: String,
  benchNumber: String,
  seatNumber: String,
  row: Number,
  column: Number,
  createdAt: { type: Date, default: Date.now }
});

seatingAllocationSchema.index({ examId: 1, studentId: 1 }, { unique: true });
seatingAllocationSchema.index({ examId: 1, roomNumber: 1 });

module.exports = mongoose.model('SeatingAllocation', seatingAllocationSchema);
