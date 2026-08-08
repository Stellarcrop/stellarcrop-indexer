# ProofMint Indexer

Contract event indexer for the ProofMint credential registry. Ingests Stellar RPC events into PostgreSQL projections.

## Setup

```bash
npm install
```

Create a `.env` file:

```env
DATABASE_URL=postgresql://localhost:5432/proofmint
STELLAR_RPC_URL=https://soroban-testnet.stellar.org
STELLAR_NETWORK=testnet
PROOFMINT_CONTRACT_ID=C...
INDEXER_POLL_INTERVAL_MS=10000
INDEXER_START_LEDGER=0
```

Run schema migrations:

```bash
psql $DATABASE_URL < schema.sql
```

Start the indexer:

```bash
npm run dev
```

## Schema

| Table | Purpose |
|-------|---------|
| `credential_events` | Immutable append-only event log |
| `credentials` | Materialized credential state |
| `issuers` | Issuer registration state |
| `indexer_checkpoints` | Last processed ledger for resume |

## Behavior

- Polls RPC events filtered by contract ID.
- Inserts events idempotently using a unique constraint on (contract_id, ledger, tx_hash, event_index).
- Updates credential and issuer projections in the same transaction as event insertion.
- Advances checkpoint only after all events through that ledger are processed.
- Serializes ticks to prevent overlapping event processing.
- Uses exponential backoff on RPC or database errors.

## Replay / Rebuild

Set `INDEXER_START_LEDGER` to an earlier ledger (or the deployment ledger) to re-ingest from that point. Existing events are skipped due to the unique constraint.

## License

Apache-2.0
