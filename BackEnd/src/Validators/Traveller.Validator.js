import { z } from "zod";

export const INTERESTS = ["Wildlife", "Culture", "Hiking", "Food", "Wellness", "Photography"];
export const OPTIONS = {
  interests: INTERESTS,
  pace: ["Relaxed", "Balanced", "Fast"],
  stay: ["Boutique lodges", "Hotels", "Homestays", "Camping"],
  groupSize: ["Solo", "Couple", "Family", "Group"],
  budget: ["Budget", "Comfort", "Luxury"]
};

export const preferencesSchema = z
  .object({
    interests: z.array(z.enum(INTERESTS)).max(INTERESTS.length),
    pace: z.enum(OPTIONS.pace),
    stay: z.enum(OPTIONS.stay),
    groupSize: z.enum(OPTIONS.groupSize),
    budget: z.enum(OPTIONS.budget),
    notifications: z.boolean()
  })
  .partial();

export const supportSchema = z.object({
  type: z.string().trim().min(2, "Choose a request type").max(60),
  reference: z.string().trim().max(40).optional().default(""),
  priority: z.enum(["Standard", "Urgent"]).optional().default("Standard"),
  description: z.string().trim().min(5, "Tell us a little more").max(4000)
});

export const savePlaceSchema = z.object({ divisionId: z.string().min(1), name: z.string().min(1) });

export const searchQuerySchema = z.object({ q: z.string().trim().max(80).optional().default("") });
