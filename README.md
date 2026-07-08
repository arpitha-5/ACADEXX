# ACADEX - Next-Gen Educational Platform

ACADEX is a comprehensive, full-stack educational management platform built to streamline academic administration, enhance student learning experiences, and facilitate seamless faculty-student interactions.

## 🚀 Features

### Core Management
- **Role-Based Access Control**: Distinct portals and functionalities for Admins, Faculty, and Students.
- **Student & Faculty Profiles**: Detailed profiles with analytics, badges, and leaderboards.

### Academic & Exam Administration
- **Exam Management**: Schedule and manage examinations effectively.
- **Smart Seating Allocation**: Automated seating arrangement and hall ticket generation.
- **Curriculum Management**: Structured curriculum paths and video learning modules.

### Learning & Engagement
- **Smart Learning**: Interactive educational tools and live classes.
- **AI Chatbot**: Intelligent assistant to help students with academic queries.
- **Quiz System**: Built-in quizzes to test knowledge and track progress.
- **Community Forum**: Real-time chat (via Socket.IO) for peer-to-peer and faculty-student discussions.
- **Event Management**: Organize and track campus events with notifications.

## 🛠️ Tech Stack

**Frontend**
- **React.js** (Create React App)
- **Tailwind CSS** (Styling)
- **Framer Motion** (Animations)
- **Recharts** (Data Visualization & Analytics)
- **Socket.io-client** (Real-time features)
- **PDF-lib** (Document generation)

**Backend**
- **Node.js & Express.js**
- **MongoDB & Mongoose**
- **Socket.IO** (Real-time communication)
- **Passport.js & JWT** (Authentication)
- **Multer** (File uploads)
- **Nodemailer** (Email notifications)

## 📁 Project Structure

```text
ACADEX/
├── frontend/             # React frontend application
├── backend/              # Express backend API server
├── backend-seating-mock/ # Seating allocation microservice/mock
└── README.md             # Project documentation
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (Local or Atlas URI)

### 1. Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   Copy `.env.example` to `.env` and fill in your MongoDB URI and JWT secrets.
   ```bash
   cp .env.example .env
   ```
4. Start the backend server:
   ```bash
   npm run dev
   ```
   *(The API will run on `http://localhost:5000`)*

### 2. Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   Create a `.env` file in the `frontend` directory:
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   ```
4. Start the React development server:
   ```bash
   npm start
   ```
   *(The app will open at `http://localhost:3000`)*

## 🔐 Default Credentials (Dev Mode)
When running the server in development mode, a default admin user is automatically seeded into the database:
- **Email:** `admin@example.com`
- **Password:** `Admin123`

## 🤝 Contributing
1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request


