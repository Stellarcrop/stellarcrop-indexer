import pg from "pg";
import { config } from "./config.js";

export const pool = config.DATABASE_URL
  ? new pg.Pool({ connectionString: config.DATABASE_URL })
  : null;

export async function writeCheckpoint(lastLedger: number): Promise<void> {
  if (!pool) {
    return;
  }

  await pool.query(
    `insert into indexer_checkpoints (name, last_ledger)
     values ($1, $2)
     on conflict (name) do update set last_ledger = excluded.last_ledger, updated_at = now()`,
    ["receipt-registry", lastLedger],
  );
}
