import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url().optional(),
  STELLAR_RPC_URL: z.string().url().default("https://soroban-testnet.stellar.org"),
  STELLAR_NETWORK: z.enum(["testnet", "mainnet"]).default("testnet"),
  RECEIPT_CONTRACT_ID: z.string().optional(),
  INDEXER_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(10_000),
});

export const config = envSchema.parse(process.env);
