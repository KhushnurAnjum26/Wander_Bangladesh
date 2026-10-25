import { z } from "zod";

const luhn = (num) => {
  let sum = 0, alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = Number(num[i]);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
};

const cardSchema = z.object({
  kind: z.literal("card"),
  holder: z.string().trim().min(2, "Enter the name on the card").max(80),
  number: z.string().transform((s) => s.replace(/[\s-]/g, "")).refine((s) => /^\d{13,19}$/.test(s) && luhn(s), "Enter a valid card number"),
  expiry: z.string().trim().regex(/^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/, "Use MM/YY"),
  cvc: z.string().regex(/^\d{3,4}$/, "3 or 4 digits")
});

const bankSchema = z.object({
  kind: z.literal("bank"),
  holder: z.string().trim().min(2, "Enter the account holder").max(80),
  bankName: z.string().trim().min(2, "Enter the bank name").max(60),
  accountNumber: z.string().transform((s) => s.replace(/\s/g, "")).refine((s) => /^\d{6,20}$/.test(s), "Enter a valid account number")
});

export const addMethodSchema = z.discriminatedUnion("kind", [cardSchema, bankSchema]);
