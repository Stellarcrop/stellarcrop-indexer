import pg from "pg";
import { config } from "./config.js";

export const pool = new pg.Pool({ connectionString: config.DATABASE_URL });

export async function getCheckpoint(name: string): Promise<number | null> {
  const result = await pool.query<{ last_ledger: string }>(
    "select last_ledger::text from indexer_checkpoints where name = $1",
    [name],
  );
  if (result.rows.length === 0) return null;
  return Number(result.rows[0].last_ledger);
}

export async function writeCheckpoint(name: string, lastLedger: number): Promise<void> {
  await pool.query(
    `insert into indexer_checkpoints (name, last_ledger, updated_at)
     values ($1, $2, now())
     on conflict (name) do update set last_ledger = excluded.last_ledger, updated_at = now()`,
    [name, lastLedger],
  );
}

export interface RawEvent {
  contractId: string;
  eventType: string;
  txHash: string;
  ledger: number;
  eventIndex: number;
  payload: unknown;
}

export async function insertEvent(event: RawEvent): Promise<bigint> {
  const result = await pool.query<{ id: string }>(
    `insert into credential_events
       (contract_id, event_type, tx_hash, ledger, event_index, payload, decoded_payload)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (contract_id, ledger, tx_hash, event_index) do nothing
     returning id`,
    [
      event.contractId,
      event.eventType,
      event.txHash,
      event.ledger,
      event.eventIndex,
      JSON.stringify(event.payload),
      JSON.stringify(event.payload),
    ],
  );
  if (result.rows.length === 0) return 0n;
  return BigInt(result.rows[0].id);
}

export async function upsertIssuer(
  contractId: string,
  walletAddress: string,
  isActive: boolean,
  eventId: bigint,
): Promise<void> {
  await pool.query(
    `insert into issuers (contract_id, wallet_address, is_active, last_event_id)
     values ($1, $2, $3, $4)
     on conflict (contract_id, wallet_address)
     do update set is_active = excluded.is_active,
                   last_event_id = excluded.last_event_id`,
    [contractId, walletAddress, isActive, eventId],
  );
}

export async function upsertCredential(
  contractId: string,
  credentialId: bigint,
  issuer: string,
  recipient: string,
  metadataHash: string,
  issuedAt: Date,
  expiresAt: Date | null,
  status: string,
  eventId: bigint,
): Promise<void> {
  await pool.query(
    `insert into credentials
       (contract_id, credential_id, issuer, recipient, metadata_hash,
        issued_at, expires_at, status, last_event_id, updated_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, now())
     on conflict (contract_id, credential_id)
     do update set issuer = excluded.issuer,
                   recipient = excluded.recipient,
                   metadata_hash = excluded.metadata_hash,
                   status = excluded.status,
                   last_event_id = excluded.last_event_id,
                   updated_at = now()`,
    [contractId, credentialId, issuer, recipient, metadataHash,
     issuedAt, expiresAt, status, eventId],
  );
}

export async function markCredentialRevoked(
  contractId: string,
  credentialId: bigint,
  revokedAt: Date,
  eventId: bigint,
): Promise<void> {
  await pool.query(
    `update credentials
     set status = 'Revoked', revoked_at = $3, last_event_id = $4, updated_at = now()
     where contract_id = $1 and credential_id = $2`,
    [contractId, credentialId, revokedAt, eventId],
  );
}

export async function withTransaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
