import * as StellarSdk from "@stellar/stellar-sdk";
import { config } from "./config.js";
import {
  getCheckpoint,
  writeCheckpoint,
  insertEvent,
  upsertIssuer,
  upsertCredential,
  markCredentialRevoked,
  withTransaction,
} from "./db.js";

const rpc = new StellarSdk.rpc.Server(config.STELLAR_RPC_URL);
const CHECKPOINT_NAME = "proofmint-credential-registry";

let running = false;
let backoff = 1_000;

async function getStartLedger(): Promise<number> {
  if (config.INDEXER_START_LEDGER != null) return config.INDEXER_START_LEDGER;
  const saved = await getCheckpoint(CHECKPOINT_NAME);
  if (saved != null) return saved + 1;
  const latest = await rpc.getLatestLedger();
  return latest.sequence;
}

async function processEvents(): Promise<void> {
  const startLedger = await getStartLedger();
  const latest = await rpc.getLatestLedger();
  const endLedger = latest.sequence;

  if (endLedger < startLedger) return;

  const batchSize = 500;
  let cursor = startLedger;

  while (cursor <= endLedger) {
    const batchEnd = Math.min(cursor + batchSize - 1, endLedger);
    const response = await rpc.getEvents({
      startLedger: cursor,
      filters: [
        {
          type: "contract",
          contractIds: [config.PROOFMINT_CONTRACT_ID],
          topics: [["*"]],
        },
      ],
      limit: 100,
    });

    for (const event of response.events) {
      try {
        const ledger = event.ledger;
        const txHash = event.txHash;
        const eventType = StellarSdk.scValToNative(event.topic[0]) as string;
        const payload = StellarSdk.scValToNative(event.value);

        await withTransaction(async () => {
          const eventId = await insertEvent({
            contractId: config.PROOFMINT_CONTRACT_ID,
            eventType,
            txHash,
            ledger: Number(ledger),
            eventIndex: 0,
            payload,
          });

          if (eventId === 0n) return;

          if (eventType === "iss_add") {
            const issuer = payload as string;
            await upsertIssuer(config.PROOFMINT_CONTRACT_ID, issuer, true, eventId);
          } else if (eventType === "iss_rm") {
            const issuer = payload as string;
            await upsertIssuer(config.PROOFMINT_CONTRACT_ID, issuer, false, eventId);
          } else if (eventType === "cred_iss") {
            const [iss, rec, h] = payload as [string, string, string];
            const credId = StellarSdk.scValToNative(event.topic[1]) as number;
            await upsertCredential(
              config.PROOFMINT_CONTRACT_ID,
              BigInt(credId),
              iss,
              rec,
              h,
              new Date(),
              null,
              "Active",
              eventId,
            );
          } else if (eventType === "cred_rev") {
            const credId = StellarSdk.scValToNative(event.topic[1]) as number;
            await markCredentialRevoked(
              config.PROOFMINT_CONTRACT_ID,
              BigInt(credId),
              new Date(),
              eventId,
            );
          }
        });
      } catch (error) {
        console.error("Error processing event:", error);
      }
    }

    cursor = batchEnd + 1;
  }

  await writeCheckpoint(CHECKPOINT_NAME, endLedger);
  backoff = 1_000;
}

async function tick(): Promise<void> {
  if (running) return;
  running = true;

  try {
    await processEvents();
  } catch (error) {
    console.error("Indexer tick error:", error);
    backoff = Math.min(backoff * 2, config.INDEXER_RETRY_MAX_MS);
    await new Promise((r) => setTimeout(r, backoff));
  } finally {
    running = false;
  }
}

async function main(): Promise<void> {
  console.log(
    JSON.stringify({
      service: "proofmint-indexer",
      contractId: config.PROOFMINT_CONTRACT_ID,
      network: config.STELLAR_NETWORK,
      status: "started",
    }),
  );

  await tick();
  setInterval(() => {
    tick().catch(console.error);
  }, config.INDEXER_POLL_INTERVAL_MS);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
