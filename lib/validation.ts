import { z } from "zod";

// Solana addresses are base58 (no 0, O, I, l) and decode to 32 bytes — typically
// 32–44 chars. This is a cheap shape check; full validation can come later if needed.
export const solanaAddressSchema = z
  .string()
  .trim()
  .regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, "Enter a valid Solana wallet address");

export const startFormSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  walletAddress: solanaAddressSchema,
});

export type StartFormValues = z.infer<typeof startFormSchema>;
