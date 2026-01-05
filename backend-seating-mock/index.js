const express = require('express');
const cors = require('cors');
const studentsRouter = require('./routes/students');
const examsRouter = require('./routes/exams');
const roomsRouter = require('./routes/rooms');
const seatingRouter = require('./routes/seating');
const paymentsRouter = require('./routes/payments');
const verifyRouter = require('./routes/verify');
const analyticsRouter = require('./routes/analytics');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/students', studentsRouter);
app.use('/api/exams', examsRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/seating', seatingRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/verify-qr', verifyRouter);
app.use('/api/analytics', analyticsRouter);

// halltickets sample redirect
app.get('/api/halltickets/sample', (req, res) => {
  return res.redirect('https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf');
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Seating mock backend running on http://localhost:${PORT}`));
