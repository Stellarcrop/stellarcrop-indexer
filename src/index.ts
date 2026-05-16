import { rpc } from "@stellar/stellar-sdk";
import { config } from "./config.js";
import { writeCheckpoint } from "./db.js";

const server = new rpc.Server(config.STELLAR_RPC_URL);

async function tick(): Promise<void> {
  const latestLedger = await server.getLatestLedger();
  await writeCheckpoint(latestLedger.sequence);

  console.log(
    JSON.stringify({
      service: "stellarcrop-indexer",
      contractId: config.RECEIPT_CONTRACT_ID ?? null,
      latestLedger: latestLedger.sequence,
      mode: "checkpoint-only",
    }),
  );
}

async function main(): Promise<void> {
  await tick();
  setInterval(() => {
    tick().catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
  }, config.INDEXER_POLL_INTERVAL_MS);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
