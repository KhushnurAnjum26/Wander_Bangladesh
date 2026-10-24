import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import "./Config/env.js"; // must be first: loads .env before anything reads process.env
import dbModule from './Config/db.js';
import createApp from "./App.js";
import seedDemoIfEmpty from './Seed.js';


import connectDB from './Config/Database.js';
import errorHandler from './Middlewares/ErrorHandler.js';

import authRoutes from './Modules/Auth/Auth.Routes.js';
import divisionRoutes from './Modules/Divisions/Division.Routes.js';
import adminRoutes from './Modules/Admin/Admin.Routes.js';
// Uncomment ONLY after all 3 files (Service, Controller, Routes) exist:
import packageRoutes from './Modules/Packages/Package.Routes.js';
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

// MongoDB connection lives in Config/db.js (owned by the DB teammate): default export or named connectDB.
const connectDB = dbModule.default ?? dbModule.connectDB ?? dbModule.connectDb ?? dbModule.connect;
if (typeof connectDB !== "function") {
  throw new Error("Server.js: Config/db.js must export the connect function (default export or `connectDB`).");
}

try {
  await connectDB();
  if (process.env.SEED_DEMO !== "false" && !env.isProd) await seedDemoIfEmpty();
  createApp().listen(env.port, () => console.log(`API listening on http://localhost:${env.port}`));
} catch (err) {
  console.error("Failed to start the server:", err?.message ?? err);
  console.error("Is MongoDB running and is the connection string in .env correct?");
  process.exit(1);
}
