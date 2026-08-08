# ProofMint Indexer

Replayable read-model service for the ProofMint credential registry.

The indexer sits between the Soroban contract and the API. It reads contract events from Stellar RPC, stores an append-only event log, and materializes `credentials` and `issuers` tables for fast API queries. It is not the source of truth: the contract remains authoritative for credential validity.

## Role in ProofMint

```text
proofmint-contracts -> Stellar RPC -> proofmint-indexer -> PostgreSQL -> proofmint-api -> web/SDK
```

The indexer is required for searchable dashboards, event history, recipient views, and API performance. Public verification should still be reconciled with contract state before production launch.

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

Create the indexer tables:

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

The API adds a separate `credential_metadata` table to the same PostgreSQL database. The indexer owns the tables listed above; do not maintain a competing credential projection schema in the API repository.

## Behavior

- Polls RPC events filtered by contract ID.
- Inserts events idempotently using a unique constraint on (contract_id, ledger, tx_hash, event_index).
- Updates credential and issuer projections in the same transaction as event insertion.
- Advances checkpoint only after all events through that ledger are processed.
- Serializes ticks to prevent overlapping event processing.
- Uses exponential backoff on RPC or database errors.

The current implementation is a testnet-oriented polling service. Before mainnet, add durable RPC history/archive coverage, production metrics, migration tooling, and integration tests against real event envelopes.

## Replay / Rebuild

Set `INDEXER_START_LEDGER` to an earlier ledger (or the deployment ledger) to re-ingest from that point. Existing events are skipped due to the unique constraint.

Do not advance a deployment or reset a database casually. If a projection must be rebuilt, stop the service, preserve the database backup, apply the documented replay procedure, and verify the resulting checkpoint.

## Related Repositories

- `proofmint-contracts` defines the event topics and payloads consumed here.
- `proofmint-api` reads these projections and serves them to applications.
- `proofmint-sdk` exposes the API shapes to integrators.
- `proofmint-web` uses the API for issuer dashboards and public history.

## License

Apache-2.0
