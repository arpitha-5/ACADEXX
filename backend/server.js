require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const authController = require('./controllers/authController_clean');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');

const PORT = process.env.PORT || 5000;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true
  }
});

// expose io instance to express app so controllers can emit events
app.set('io', io);
// also store io in a small module so models/hooks can access it without req
try {
  require('./utils/io').setIo(io);
} catch (e) {
  console.warn('Could not set io in utils/io', e?.message || e);
}

app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001'], credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Root endpoints used by the frontend (compatibility)
app.post('/send-register-otp', authController.sendRegisterOtp);
app.post('/send-forgot-otp', authController.sendForgotOtp);
app.post('/reset-password', authController.resetPassword);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/student', require('./routes/studentRoutes'));
// Faculty extras: approvals, staff directory, badges, leaderboard, analytics, profile
app.use('/api/faculty/extras', require('./routes/facultyExtras'));
app.use('/api/community', require('./routes/community'));
app.use('/api/quiz', require('./routes/quiz'));
app.use('/api/chatbot', require('./routes/chatbot'));
// Events routes (organizer APIs)
app.use('/api/events', require('./routes/event'));
// Faculty APIs
app.use('/api/faculty', require('./routes/faculty'));
// Notifications
app.use('/api/notifications', require('./routes/notifications'));
// Exam / seating routes
app.use('/api/exam', require('./routes/exam'));
// Mount seating manager routes (separate controller with file persistence)
app.use('/api/seating', require('./routes/seating'));
// Hall ticket and seating allocation routes
app.use('/api/hallticket', require('./routes/hallTicket'));
app.use('/api/seating-allocation', require('./routes/seatingAllocation'));
// Exam management routes
app.use('/api/exam-management', require('./routes/examManagement'));
// Smart Learning & Live Class routes
app.use('/api/smart-learning', require('./routes/smartLearning'));

// Dev-only: POST /api/dev/seed-admin -> create or return admin credentials
if (process.env.NODE_ENV !== 'production') {
  app.post('/api/dev/seed-admin', async (req, res) => {
    try {
      const bcrypt = require('bcryptjs');
      const User = require('./models/User');
      const email = (req.body && req.body.email) || 'admin@example.com';
      const password = (req.body && req.body.password) || 'Admin123';

      let user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        const passwordHash = await bcrypt.hash(password, 10);
        user = await User.create({ name: 'Admin', email: email.toLowerCase(), passwordHash, roles: ['admin'] });
        return res.json({ success: true, message: 'Created admin', email: user.email, password });
      }

      // if exists, ensure admin role present
      if (!user.roles || !user.roles.includes('admin')) {
        user.roles = Array.from(new Set([...(user.roles || []), 'admin']));
        await user.save();
      }

      return res.json({ success: true, message: 'Admin exists', email: user.email });
    } catch (err) {
      console.error('dev seed-admin error', err);
      return res.status(500).json({ success: false, message: 'Seed failed', error: err.message || String(err) });
    }
  });
}

// Socket.IO real-time chat
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', (room) => {
    socket.join(room);
    console.log(`User ${socket.id} joined room: ${room}`);
  });

  socket.on('send-message', ({ room, message, sender }) => {
    io.to(room).emit('receive-message', {
      message,
      sender,
      timestamp: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

async function start() {
  await connectDB();

  // Dev-only: ensure a test admin exists for local development
  if (process.env.NODE_ENV !== 'production') {
    try {
      const bcrypt = require('bcryptjs');
      const User = require('./models/User');
      const adminEmail = 'admin@example.com';
      const existing = await User.findOne({ email: adminEmail });
      if (!existing) {
        const passwordHash = await bcrypt.hash('Admin123', 10);
        await User.create({ name: 'Admin', email: adminEmail, passwordHash, roles: ['admin'] });
        console.log('Dev seed: created admin user', adminEmail);
      } else {
        console.log('Dev seed: admin user already exists');
      }
    } catch (err) {
      console.error('Dev seed admin error:', err.message || err);
    }
  }

  server.listen(PORT, () => console.log(`✅ Server running on ${PORT}`));
}

start();

// Dev-only: expose DB connection info to help debugging local setups
if (process.env.NODE_ENV !== 'production') {
  const mongoose = require('mongoose');
  app.get('/api/dev/db-info', (req, res) => {
    try {
      return res.json({
        host: mongoose.connection.host || null,
        readyState: mongoose.connection.readyState || null,
        mongoUriEnv: process.env.MONGODB_URI || process.env.MONGO_URI || null
      });
    } catch (err) {
      return res.status(500).json({ error: err.message || String(err) });
    }
  });
}
