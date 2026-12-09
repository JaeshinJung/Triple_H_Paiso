import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MEMO_PROGRAM_ADDRESS } from "@solana-program/memo";
import { getBase58Decoder, type Base64EncodedWireTransaction } from "@solana/kit";
import { createProofApi } from "./api.js";
import type { PendingTransaction } from "./devnet.js";
import { makeMemo, type Commitment, type FinalizedTransaction } from "./proof.js";
import { ProofStore } from "./proof-store.js";

const issuer = getBase58Decoder().decode(Buffer.alloc(32, 7));
const token = randomBytes(32).toString("hex");
const receivableId = "sydney-smoke-262bbff9ab06875c";
const award: Commitment = {
  schemaVersion: 1,
  event: {
    eventId: "award-001",
    receivableId,
    type: "AWARD_CONFIRMED",
    sequence: 1,
    confirmedAt: "2026-11-28T01:00:00.000Z",
    amountKrw: "3500000",
    balanceAfterKrw: "3500000",
  },
  salt: "01".repeat(32),
};
const repayment: Commitment = {
  ...award,
  event: {
    ...award.event,
    eventId: "repayment-001",
    type: "REPAYMENT_CONFIRMED",
    sequence: 2,
    confirmedAt: "2026-11-28T01:05:00.000Z",
    amountKrw: "3000000",
    balanceAfterKrw: "500000",
  },
  salt: "02".repeat(32),
};

test("the API deduplicates concurrent delivery and preserves a signed attempt across restarts", async () => {
  const directory = await mkdtemp(join(tmpdir(), "fishcredit-api-"));
  const dbPath = join(directory, "proofs.sqlite");
  const finalized = new Map<string, FinalizedTransaction & { slot: bigint }>();
  const signed: string[] = [];
  const submitted: string[] = [];
  let finalizedReads = 0;
  const chain = {
    issuer,
    async sign(commitment: Commitment) {
      signed.push(commitment.event.eventId);
      const transactionId = getBase58Decoder().decode(Buffer.alloc(64, commitment.event.sequence));
      const wireTransaction = Buffer.from(makeMemo(commitment)).toString("base64") as Base64EncodedWireTransaction;
      return { transactionId, wireTransaction, lastValidBlockHeight: "100" };
    },
    async submitAndWait(attempt: PendingTransaction) {
      const { transactionId, wireTransaction } = attempt;
      submitted.push(transactionId);
      const previous = finalized.get(transactionId);
      if (previous) return previous;
      const result = {
        slot: BigInt(submitted.length),
        meta: { err: null },
        transaction: {
          signatures: [transactionId],
          message: {
            accountKeys: [issuer, MEMO_PROGRAM_ADDRESS],
            header: { numRequiredSignatures: 1 },
            instructions: [{
              programIdIndex: 1,
              accounts: [0],
              data: getBase58Decoder().decode(Buffer.from(wireTransaction, "base64")),
            }],
          },
        },
      };
      finalized.set(transactionId, result);
      if (submitted.length === 1) throw new Error("RPC disconnected after submitting");
      return result;
    },
    async fetchFinalized(transactionId: string) {
      finalizedReads++;
      return finalized.get(transactionId) ?? null;
    },
  };

  async function start() {
    const store = new ProofStore(dbPath, issuer);
    const { server, stopWorker } = createProofApi(store, chain, token, 20);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const bound = server.address();
    assert(bound && typeof bound !== "string");
    const base = `http://127.0.0.1:${bound.port}`;
    return {
      async close() {
        await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
        await stopWorker();
        store.close();
      },
      request(path: string, body?: object, auth = true) {
        return fetch(base + path, {
          method: body ? "POST" : "GET",
          headers: {
            ...(auth ? { Authorization: `Bearer ${token}` } : {}),
            ...(body ? { "Content-Type": "application/json" } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
      },
    };
  }

  let api: Awaited<ReturnType<typeof start>> | undefined;
  async function waitForStatus(eventId: string, predicate: (status: Record<string, unknown>) => boolean) {
    assert(api);
    for (let i = 0; i < 150; i++) {
      const response = await api.request(`/v1/events/${eventId}`);
      assert.equal(response.status, 200);
      const status = await response.json();
      if (predicate(status)) return status;
      await sleep(20);
    }
    throw new Error(`Timed out waiting for status of ${eventId}`);
  }

  try {
    api = await start();
    const guide = await api.request("/guide", undefined, false);
    assert.equal(guide.status, 200);
    assert.match(guide.headers.get("content-type") ?? "", /^text\/html/);
    assert.match(await guide.text(), /\/v1\/proofs\/verify/);
    const health = await api.request("/healthz", undefined, false);
    assert.deepEqual(await health.json(), { status: "ok", cluster: "devnet" });
    assert.equal((await api.request("/v1/events", award, false)).status, 401);
    assert.equal((await api.request("/v1/events", { ...award, salt: "bad" })).status, 400);
    const duplicates = await Promise.all([api.request("/v1/events", award), api.request("/v1/events", award)]);
    assert.deepEqual(duplicates.map((response) => response.status), [202, 202]);
    assert.equal(duplicates[0].headers.get("location"), "/v1/events/award-001");
    const changed = { ...award, salt: "03".repeat(32) };
    assert.equal((await api.request("/v1/events", changed)).status, 409);
    const duplicateSequence = { ...award, event: { ...award.event, eventId: "different-event" } };
    assert.equal((await api.request("/v1/events", duplicateSequence)).status, 409);
    await waitForStatus("award-001", (event) => event.lastError === "chain_unavailable");
    await api.close();
    api = undefined;

    // Simulate an older queue row that saved the v1 display text before the rollout.
    const db = new DatabaseSync(dbPath);
    try {
      db.prepare("UPDATE events SET memo = ? WHERE event_id = ?").run(makeMemo(award, 1), award.event.eventId);
    } finally {
      db.close();
    }
    api = await start();
    assert.equal((await api.request("/v1/events", award)).status, 202);
    assert.equal((await api.request("/v1/events", repayment)).status, 202);
    const confirmedAward = await waitForStatus("award-001", (event) => event.status === "finalized");
    await waitForStatus("repayment-001", (event) => event.status === "finalized");
    assert.deepEqual(signed, ["award-001", "repayment-001"]);
    assert.equal(submitted.filter((id) => id === confirmedAward.transactionId).length, 2);
    const repeated = await api.request("/v1/events", award);
    assert.equal(repeated.status, 200);
    assert.equal((await repeated.json()).transactionId, confirmedAward.transactionId);
    const response = await api.request(`/v1/receivables/${receivableId}/proofs`);
    assert.equal(response.status, 200);
    const { proofs } = await response.json();
    assert.deepEqual(proofs.map(({ receipt }: { receipt: Commitment }) => receipt.event.sequence), [1, 2]);
    assert.equal(proofs[0].memo, makeMemo(award));
    const proof = proofs[1].receipt;
    const verification = await api.request("/v1/proofs/verify", proof);
    assert.equal(verification.status, 200);
    assert.equal((await verification.json()).memo, makeMemo(repayment));
    const changedProof = { ...proof, event: { ...proof.event, amountKrw: "3000001" } };
    assert.equal((await api.request("/v1/proofs/verify", changedProof)).status, 422);

    const readsBeforeDemo = finalizedReads;
    const [demo, repeatedDemo] = await Promise.all([
      api.request("/demo/verify", undefined, false),
      api.request("/demo/verify", undefined, false),
    ]);
    assert.equal(demo.status, 200);
    assert.equal(repeatedDemo.status, 200);
    const report = await demo.json();
    assert.deepEqual(await repeatedDemo.json(), report);
    assert.deepEqual(report, {
      cluster: "devnet", checkedAt: report.checkedAt, awardStatus: 200, repaymentStatus: 200, modifiedStatus: 422,
    });
    assert.equal(new Date(report.checkedAt).toISOString(), report.checkedAt);
    assert.equal(finalizedReads - readsBeforeDemo, 2);
    assert.equal((await api.request(`/demo/verify?receivableId=${receivableId}`, undefined, false)).status, 401);
    assert.equal((await api.request("/v1/proofs/verify", proof, false)).status, 401);
  } finally {
    await api?.close();
    await rm(directory, { recursive: true, force: true });
  }
});
