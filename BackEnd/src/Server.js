import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { UPLOAD_DIR } from './Config/Cloudinary.js';

import connectDB from './Config/Database.js';
import errorHandler from './Middlewares/ErrorHandler.js';

// Our modules
import authRoutes from './Modules/Auth/Auth.Routes.js';
import divisionRoutes from './Modules/Divisions/Division.Routes.js';
import adminRoutes from './Modules/Admin/Admin.Routes.js';
import packageRoutes from './Modules/Packages/Package.Routes.js';
import bookingRoutes from './Modules/Bookings/Booking.Routes.js';
import paymentRoutes from './Modules/Payments/Payment.Routes.js';
import reportRoutes from './Modules/Reports/Report.Routes.js';
import reviewRoutes from './Modules/Reviews/Review.Routes.js';
import statsRoutes from './Modules/Stats/Stats.Routes.js';

// Teammate's traveller modules
import messageRoutes from './Modules/Messages/Message.Routes.js';
import notificationRoutes from './Modules/Notifications/Notification.Routes.js';
import supportRoutes from './Modules/Support/Support.Routes.js';
import travellerRoutes from './Modules/Traveller/Traveller.Routes.js';
import savedPlaceRoutes from './Modules/SavedPlaces/SavedPlace.Routes.js';
import contactRoutes from './Modules/Contact/Contact.Routes.js';
import packageBookingRoutes from './Modules/Bookings/PackageBooking.Routes.js';
import recommendationRoutes from './Modules/Recommendations/Recommendation.Routes.js';
import agencyRoutes from './Modules/Agency/Agency.Routes.js';
// import contactRoutes from './Modules/Contact/Contact.Routes.js';


const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // SSLCommerz sends form data

app.get('/', (req, res) => res.send('Wander Bangladesh API is running'));
app.get('/api/health', (req, res) => res.json({ success: true, message: 'OK' }));

app.use('/api/auth', authRoutes);
app.use('/api/divisions', divisionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/package-bookings', packageBookingRoutes);
app.use('/api/recommendations', recommendationRoutes); // AI dining assistant
app.use('/api/reviews', reviewRoutes);
app.use('/api/stats', statsRoutes);

app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/traveller', travellerRoutes);
app.use('/api/saved-places', savedPlaceRoutes);
app.use('/api/agency', agencyRoutes);
app.use('/api/contact', contactRoutes);


// Images uploaded from the admin dashboard (when Cloudinary isn't configured)
app.use('/api/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
// app.use('/api/contact', contactRoutes);
app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
});