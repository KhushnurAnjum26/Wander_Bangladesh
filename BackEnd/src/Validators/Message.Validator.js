import { z } from "zod";

export const composeSchema = z.object({
  recipient: z.string().trim().min(2, "Choose who to message").max(80),
  subject: z.string().trim().min(2, "Enter a subject").max(120),
  relatedRef: z.string().trim().max(40).optional().default(""),
  body: z.string().trim().min(1, "Write a message").max(4000)
});

export const replySchema = z.object({
  body: z.string().trim().min(1, "Write a message").max(4000)
});
