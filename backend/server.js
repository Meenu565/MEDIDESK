const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');
require('dotenv').config();

const app = express();

// --- CRITICAL FIX ---
// Only connect to the database if we are NOT in a test environment
if (process.env.NODE_ENV !== 'test') {
  connectDB();
}
// --- END FIX ---


// Initialize Middleware
app.use(cors());
app.use(express.json({ extended: false }));

// Define API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/records',require('./routes/medicalRecordRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));

// Simple test route
app.get('/', (req, res) => res.send('MediDesk API is Running'));

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => console.log(`Backend server started on port ${PORT}`));
}

// Export the app for testing purposes
module.exports = app;

