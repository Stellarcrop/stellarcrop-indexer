import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url().default("postgresql://localhost:5432/proofmint"),
  STELLAR_RPC_URL: z.string().url().default("https://soroban-testnet.stellar.org"),
  STELLAR_NETWORK: z.enum(["testnet", "mainnet"]).default("testnet"),
  PROOFMINT_CONTRACT_ID: z.string().min(1),
  INDEXER_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(10_000),
  INDEXER_START_LEDGER: z.coerce.number().int().nonnegative().optional(),
  INDEXER_RETRY_MAX_MS: z.coerce.number().int().positive().default(60_000),
});

export const config = envSchema.parse(process.env);
