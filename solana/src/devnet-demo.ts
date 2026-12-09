import { generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, rm, writeFile } from "node:fs/promises";
import { address } from "@solana/kit";
import {
  assertDevnet,
  fetchFinalized,
  getIssuerBalance,
  loadSigner,
  signMemo,
  submitAndWait,
  type PendingTransaction,
} from "./devnet.js";
import { verifyDemoPair, verifyMemo, type Commitment, type Receipt } from "./proof.js";

const stateDir = ".devnet";
const keyPath = `${stateDir}/issuer-keypair.json`;
const issuerPath = `${stateDir}/issuer-address.txt`;
const bundlePath = "demo-proofs.json";

type DemoState = {
  issuer: string;
  events: {
    commitment: Commitment;
    pending?: PendingTransaction;
    receipt?: Receipt;
  }[];
};

type DemoBundle = { cluster: "devnet"; receipts: Receipt[] };

async function readLocalFile(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

async function saveJson(path: string, value: object): Promise<void> {
  const temporaryPath = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(value, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600,
  });
  await rename(temporaryPath, path);
}

async function initialize(): Promise<void> {
  await mkdir(stateDir, { recursive: true, mode: 0o700 });
  if ((await readLocalFile(keyPath)) === undefined) {
    const { privateKey } = generateKeyPairSync("ed25519");
    const { d, x } = privateKey.export({ format: "jwk" });
    if (!d || !x) throw new Error("Could not export the Devnet keypair");
    const bytes = Buffer.concat([Buffer.from(d, "base64url"), Buffer.from(x, "base64url")]);
    await writeFile(keyPath, JSON.stringify([...bytes]) + "\n", { flag: "wx", mode: 0o600 });
  }
  const issuer = (await loadSigner(keyPath)).address;
  const configuredIssuer = await readLocalFile(issuerPath);
  if (configuredIssuer === undefined) {
    await writeFile(issuerPath, issuer + "\n", { flag: "wx", mode: 0o600 });
  } else if (configuredIssuer.trim() !== issuer) {
    throw new Error("The local signer and trusted issuer configuration disagree");
  }
  console.log(`Devnet issuer: ${issuer}`);
}

function createDemoState(issuer: string): DemoState {
  const receivableId = randomUUID();
  const confirmedAt = new Date();
  const events = [
    { type: "AWARD_CONFIRMED", sequence: 1, amountKrw: "3500000", balanceAfterKrw: "3500000" },
    { type: "REPAYMENT_CONFIRMED", sequence: 2, amountKrw: "3000000", balanceAfterKrw: "500000" },
  ] as const;
  return {
    issuer,
    events: events.map((event) => ({
      commitment: {
        schemaVersion: 1,
        salt: randomBytes(32).toString("hex"),
        event: {
          ...event,
          eventId: randomUUID(),
          receivableId,
          confirmedAt: new Date(confirmedAt.getTime() + event.sequence - 1).toISOString(),
        },
      },
    })),
  };
}

async function publish(name?: string): Promise<void> {
  if (name !== undefined && !/^[a-z0-9][a-z0-9-]{0,39}$/.test(name)) {
    throw new Error("Demo name must be 1 to 40 lowercase letters, digits or hyphens, starting with a letter or digit");
  }
  const suffix = name === undefined ? "" : `-${name}`;
  const statePath = `${stateDir}/state${suffix}.json`;
  const outputPath = `demo-proofs${suffix}.json`;
  const signer = await loadSigner(keyPath);
  await assertDevnet();
  const lockPath = `${stateDir}/publish${suffix}.lock`;
  const lock = await open(lockPath, "wx");
  try {
    const saved = await readLocalFile(statePath);
    const state: DemoState = saved === undefined ? createDemoState(signer.address) : JSON.parse(saved);
    if (state.issuer !== signer.address) throw new Error("Demo state belongs to a different issuer");
    verifyDemoPair(state.events.map(({ commitment }) => commitment));
    if (saved === undefined) await saveJson(statePath, state);
    if (state.events.some(({ receipt }) => !receipt)) {
      const { value: balance } = await getIssuerBalance(signer);
      if (balance === 0n) throw new Error(`Fund Devnet issuer ${signer.address} with test SOL`);
    }

    const receipts: Receipt[] = [];
    for (const item of state.events) {
      if (item.receipt === undefined) {
        if (item.pending === undefined) {
          item.pending = await signMemo(item.commitment, signer);
          await saveJson(statePath, state);
        }
        const transactionId = item.pending.transactionId;
        console.log(`${item.commitment.event.type}: ${transactionId}`);
        const result = await submitAndWait(item.pending);
        if (result === null || (result.meta && result.meta.err !== null)) {
          delete item.pending;
          await saveJson(statePath, state);
          throw new Error(`Transaction ${transactionId} expired or failed on Devnet. Rerun the same command to retry.`);
        }
        const receipt = { ...item.commitment, transactionId };
        verifyMemo(receipt, result, signer.address);
        item.receipt = receipt;
        delete item.pending;
        await saveJson(statePath, state);
      }
      receipts.push(item.receipt);
    }

    const bundle: DemoBundle = { cluster: "devnet", receipts };
    await saveJson(outputPath, bundle);
    console.log(`Saved ${bundle.receipts.length} receipts in ${outputPath}`);
  } finally {
    await lock.close();
    await rm(lockPath);
  }
}

async function verify(path: string, configuredIssuer?: string): Promise<void> {
  const trustedIssuer = configuredIssuer ?? (await readLocalFile(issuerPath))?.trim();
  if (!trustedIssuer) throw new Error("Use npm run demo:verify -- <bundle-path> <trusted-issuer>");
  const issuer = address(trustedIssuer);
  const bundle: DemoBundle = JSON.parse(await readFile(path, "utf8"));
  if (bundle.cluster !== "devnet") throw new Error("Expected a Devnet bundle");
  verifyDemoPair(bundle.receipts);
  const [award, repayment] = bundle.receipts;
  if (award.transactionId === repayment.transactionId) {
    throw new Error("Expected two distinct transaction IDs");
  }
  await assertDevnet();
  for (const receipt of bundle.receipts) {
    const result = await fetchFinalized(receipt.transactionId);
    if (!result) throw new Error(`Finalized transaction not found: ${receipt.transactionId}`);
    const memo = verifyMemo(receipt, result, issuer);
    console.log(`${receipt.event.type} | finalized slot ${result.slot} | ${memo}\nhttps://explorer.solana.com/tx/${receipt.transactionId}?cluster=devnet`);
  }
  console.log(`Verified both receipts for ${award.event.receivableId}. Remaining balance: ${repayment.event.balanceAfterKrw} KRW.`);
}

const [, , command, path, issuer] = process.argv;
try {
  switch (command) {
    case "init": await initialize(); break;
    case "publish": await publish(path); break;
    case "verify": await verify(path ?? bundlePath, issuer); break;
    default: throw new Error("Use demo:init, demo:publish or demo:verify");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
