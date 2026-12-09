import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { createProofApi } from "./api.js";
import { assertDevnet, fetchFinalized, loadSigner, signMemo, submitAndWait } from "./devnet.js";
import { ProofStore } from "./proof-store.js";

const token = process.env.FISHCREDIT_API_TOKEN ?? "";
if (!/^[!-~]{32,}$/.test(token)) {
  throw new Error("Set FISHCREDIT_API_TOKEN to a random token with at least 32 printable characters");
}
const host = process.env.FISHCREDIT_API_HOST ?? "127.0.0.1";
const port = Number(process.env.FISHCREDIT_API_PORT ?? 8787);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid FISHCREDIT_API_PORT");
const databasePath = process.env.FISHCREDIT_API_DB_PATH ?? ".devnet/api.sqlite";
const keyPath = process.env.FISHCREDIT_ISSUER_KEYPAIR ?? ".devnet/issuer-keypair.json";
process.umask(0o077);

await assertDevnet();
const signer = await loadSigner(keyPath);
await mkdir(dirname(databasePath), { recursive: true, mode: 0o700 });
const store = new ProofStore(databasePath, signer.address);
const { server, stopWorker } = createProofApi(store, {
  issuer: signer.address,
  sign: (commitment) => signMemo(commitment, signer),
  submitAndWait,
  fetchFinalized,
}, token);

try {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.off("error", reject);
      resolve();
    });
  });
} catch (error) {
  await stopWorker();
  store.close();
  throw error;
}
console.log(`FishCredit Devnet proof API listening on ${host}:${port} for issuer ${signer.address}`);
