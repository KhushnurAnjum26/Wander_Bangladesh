import mongoose from "mongoose";
import { ApiError } from "./ApiError.js";

export const todayStr = () => new Date().toISOString().slice(0, 10);

export const daysBetweenInclusive = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;

export const daysUntil = (dateStr) => Math.round((Date.parse(dateStr) - Date.parse(todayStr())) / 86400000);

export const refCode = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase().slice(-4)}${Math.floor(Math.random() * 900 + 100)}`;

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Malformed ids are simply "not found" instead of a 500 cast error. */
export function assertObjectId(id, message = "Not found.") {
  if (!mongoose.isValidObjectId(id) || String(id).length !== 24) throw new ApiError(404, message);
  return id;
}

export const formatBdt = (n) => `৳${Math.abs(Math.round(n)).toLocaleString("en-US")}`;

// Display name used by the platform's own support inbox (matches the branding shown in the UI).
export const SUPPORT_NAME = "Explore Bangladesh Support";
