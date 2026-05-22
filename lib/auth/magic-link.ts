// Magic-link auth: create a signed, hashed token, email it via Resend, and verify
// it on callback. Tokens expire 15 min after creation. No passwords, ever.

// TODO: createMagicLink(email) -> stores hashed token, returns the signed link.
export async function createMagicLink(): Promise<string> {
  throw new Error("Not implemented");
}

// TODO: verifyMagicLink(token) -> validates + marks used, returns the email.
export async function verifyMagicLink(): Promise<string> {
  throw new Error("Not implemented");
}
