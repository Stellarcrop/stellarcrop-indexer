# StellarCrop Indexer

This package is the starter Stellar event indexer. It is designed to become a standalone `stellarcrop-indexer` repo later.

## Current scope

- Connects to Stellar RPC.
- Polls the latest ledger.
- Stores an indexer checkpoint when Postgres is configured.
- Leaves contract event ingestion as an issue-ready contribution track.

## Run

```bash
cp .env.example .env
npm run dev -w @stellarcrop/indexer
```

## Next contribution issues

- Fetch contract events for `RECEIPT_CONTRACT_ID`.
- Decode receipt lifecycle events.
- Upsert `receipts` and `receipt_events`.
- Add retry/backoff and checkpoint resume behavior.
