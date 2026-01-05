// Simple in-memory sample data for the mock backend
const students = [
  { _id: 's1', name: 'Alice Johnson', rollNo: 'CSE001', branch: 'CSE', year: 3, section: 'A' },
  { _id: 's2', name: 'Bob Smith', rollNo: 'CSE002', branch: 'CSE', year: 3, section: 'A' },
  { _id: 's3', name: 'Charlie Lee', rollNo: 'ECE001', branch: 'ECE', year: 2, section: 'B' },
  { _id: 's4', name: 'Dana White', rollNo: 'EEE001', branch: 'EEE', year: 1, section: 'C' },
  { _id: 's5', name: 'Evan Brown', rollNo: 'CSE003', branch: 'CSE', year: 3, section: 'A' }
];

const exams = [
  { _id: 'e1', title: 'Midterm - Data Structures', date: new Date(Date.now() + 1000*60*60*24*7).toISOString(), branch: 'CSE', semester: 5, hallTicketAvailable: false },
  { _id: 'e2', title: 'Endterm - Circuits', date: new Date(Date.now() + 1000*60*60*24*14).toISOString(), branch: 'ECE', semester: 3, hallTicketAvailable: true }
];

const rooms = [
  { _id: 'r1', roomCode: 'R101', rows: 6, cols: 8, capacity: 48, floor: '1', block: 'A' },
  { _id: 'r2', roomCode: 'R102', rows: 4, cols: 6, capacity: 24, floor: '1', block: 'A' }
];

const payments = [
  { _id: 'p1', studentName: 'Alice Johnson', rollNo: 'CSE001', examTitle: 'Midterm - Data Structures', status: 'PAID', paymentId: 'pay_001' }
];

module.exports = { students, exams, rooms, payments };
