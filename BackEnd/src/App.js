import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { env } from "./Config/env.js";
import { notFound, errorHandler } from "./Middlewares/ErrorHandler.js";

import authRoutes from "./Modules/Auth/Auth.Routes.js";
import divisionRoutes from "./Modules/Divisions/Divisions.Routes.js";
import bookingRoutes from "./Modules/Bookings/Bookings.Routes.js";
import paymentRoutes from "./Modules/Payments/Payments.Routes.js";
import savedPlaceRoutes from "./Modules/SavedPlaces/SavedPlaces.Routes.js";
import messageRoutes from "./Modules/Messages/Messages.Routes.js";
import notificationRoutes from "./Modules/Notifications/Notifications.Routes.js";
import supportRoutes from "./Modules/Support/Support.Routes.js";
import travellerRoutes from "./Modules/Traveller/Traveller.Routes.js";

/** Builds the Express app (no listening, no DB connection) - Server.js starts it, tests import it. */
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    const up = mongoose.connection.readyState === 1;
    res.status(up ? 200 : 503).json({ success: up, data: { db: up ? "connected" : "disconnected" } });
  });

  // Public
  app.use("/api/auth", authRoutes);
  app.use("/api/divisions", divisionRoutes);

  // Traveller (login + role "traveller" required)
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/saved-places", savedPlaceRoutes);
  app.use("/api/messages", messageRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/support", supportRoutes);
  app.use("/api/traveller", travellerRoutes);

  // Agency / admin teammates: mount your routers here, e.g.
  //   app.use("/api/packages", packageRoutes);
  //   app.use("/api/admin", adminRoutes);

  app.use("/api", notFound);
  app.use(errorHandler);
  return app;
}

export default createApp;
