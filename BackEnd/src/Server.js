import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import connectDB from './Config/Database.js';
import errorHandler from './Middlewares/ErrorHandler.js';

import authRoutes from './Modules/Auth/Auth.Routes.js';
import divisionRoutes from './Modules/Divisions/Division.Routes.js';
import adminRoutes from './Modules/Admin/Admin.Routes.js';
// Uncomment ONLY after all 3 files (Service, Controller, Routes) exist:
import packageRoutes from './Modules/Packages/Package.Routes.js';
import agencyRoutes from './Modules/Agency/Agency.Routes.js'; // ← নতুন
// import bookingRoutes from './Modules/Bookings/Booking.Routes.js';
// import paymentRoutes from './Modules/Payments/Payment.Routes.js';
// import reviewRoutes  from './Modules/Reviews/Review.Routes.js';
// import reportRoutes  from './Modules/Reports/Report.Routes.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => res.send('Wander Bangladesh API is running'));
app.get('/api/health', (req, res) => res.json({ success: true, message: 'OK' }));

app.use('/api/auth', authRoutes);
app.use('/api/divisions', divisionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/agency', agencyRoutes); // ← নতুন
// app.use('/api/bookings', bookingRoutes);
// app.use('/api/payments', paymentRoutes);
// app.use('/api/reviews', reviewRoutes);
// app.use('/api/reports', reportRoutes);

app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
});