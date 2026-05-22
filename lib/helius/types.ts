// Types for the Helius enhanced transactions API response.
// Fill in based on /v0/addresses/{address}/transactions payloads as parsing lands.

export interface HeliusTransaction {
  signature: string;
  timestamp: number;
  // ...add fields actually consumed by the parser.
}
