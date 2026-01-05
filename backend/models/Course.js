const mongoose = require('mongoose');

const syllabusUnitSchema = new mongoose.Schema({
  title: String,
  description: String,
  order: Number
}, { _id: false });

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  code: { type: String },
  year: { type: String },
  branch: { type: String },
  section: { type: String },
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  syllabusUnits: [syllabusUnitSchema]
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);
