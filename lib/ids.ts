// UUID v4 generation. Web Crypto is available on both Workers and Node.
export function newId(): string {
  return crypto.randomUUID();
}
