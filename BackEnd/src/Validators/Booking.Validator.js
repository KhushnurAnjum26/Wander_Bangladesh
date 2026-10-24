import { z } from "zod";
import { divisionIds } from "../Utils/Catalog.js";
import { daysBetweenInclusive } from "../Utils/Helpers.js";

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date");

const divisionsField = z
  .array(z.string())
  .min(1, "Choose at least one division")
  .max(8)
  .refine((a) => a.every((id) => divisionIds.has(id)), "Unknown division");

export const createBookingSchema = z
  .object({
    title: z.string().trim().min(3, "Give your journey a name").max(100),
    startDate: isoDate,
    endDate: isoDate,
    travelers: z.coerce.number().int().min(1, "At least 1 traveller").max(30, "Up to 30 travellers"),
    startPoint: z.string().trim().max(100).optional().default(""),
    interests: z.array(z.string().trim().max(40)).max(12).optional().default([]),
    divisions: divisionsField
  })
  .refine((d) => d.endDate >= d.startDate, { path: ["endDate"], message: "End date must be on or after the start date" })
  .refine((d) => daysBetweenInclusive(d.startDate, d.endDate) <= 60, { path: ["endDate"], message: "Journeys can be up to 60 days" });

export const updateBookingSchema = z
  .object({
    title: z.string().trim().min(3).max(100),
    startDate: isoDate,
    endDate: isoDate,
    travelers: z.coerce.number().int().min(1).max(30),
    startPoint: z.string().trim().max(100),
    interests: z.array(z.string().trim().max(40)).max(12),
    divisions: divisionsField
  })
  .partial();

export const confirmBookingSchema = z.object({
  useCredits: z.boolean().optional().default(true),
  methodId: z.string().optional()
});
