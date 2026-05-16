# StellarCrop Indexer

Chain data ingestion service for StellarCrop.

This repo tracks Stellar/Soroban activity relevant to receipt lifecycle events and persists normalized records for API consumption.

## Responsibilities

- Poll Stellar RPC and track ledger progression
- Ingest receipt contract events
- Decode and normalize lifecycle events
- Persist checkpoints and replay safely on restart

## Tech Stack

- Node.js + TypeScript
- Stellar RPC client
- PostgreSQL

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

## Current Scope

Implemented:
- RPC connectivity
- Latest-ledger polling
- Checkpoint persistence when DB is configured

Pending:
- Receipt contract event ingestion
- Event decoding and upsert pipelines
- Retry/backoff + resilient checkpoint resume

## Environment

See `.env.example` for:
- `STELLAR_RPC_URL`
- `STELLAR_NETWORK_PASSPHRASE`
- `RECEIPT_CONTRACT_ID`
- `DATABASE_URL`
- `POLL_INTERVAL_MS`

## Contribution Tracks

- Build event fetcher for `RECEIPT_CONTRACT_ID`
- Implement event decoders for issue/transfer/redeem
- Create idempotent write model for `receipts` and `receipt_events`
- Add observability (structured logs + metrics)
- Add integration tests with fixture ledgers

## Related Repositories

- `stellarcrop-contracts`
- `stellarcrop-api`
- `stellarcrop-shared`
- `stellarcrop-web`
