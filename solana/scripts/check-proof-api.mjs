import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 1 && args[0] === "--publish-sample"),
  "Usage: node scripts/check-proof-api.mjs [--publish-sample]");
const publish = args.length === 1;
const baseUrl = process.env.FISHCREDIT_BASE_URL;
const token = process.env.FISHCREDIT_API_TOKEN;
assert(baseUrl && token, "Set FISHCREDIT_BASE_URL and FISHCREDIT_API_TOKEN");

async function request(path, expectedStatus, { body, authenticated = true } = {}) {
  const url = new URL(path, baseUrl);
  const response = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(authenticated ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  assert.equal(response.status, expectedStatus, `${response.status} from ${path}, expected ${expectedStatus}`);
  return { headers: response.headers, json: await response.json() };
}

async function waitForFinalized(path) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    const { json } = await request(path, 200);
    if (json.status === "finalized") return json;
    assert.equal(json.status, "pending");
    await delay(2000);
  }
  throw new Error(`Devnet finalization timed out for ${path}`);
}

const samples = [
  { id: "award", type: "AWARD_CONFIRMED", label: "낙찰 확정", amountKrw: "3500000", balanceAfterKrw: "3500000" },
  { id: "partial", type: "REPAYMENT_CONFIRMED", label: "부분상환 확정", amountKrw: "3000000", balanceAfterKrw: "500000" },
  { id: "payoff", type: "REPAYMENT_CONFIRMED", label: "완납 확정", amountKrw: "500000", balanceAfterKrw: "0" },
];
const receivableId = publish ? `proof-check-${randomBytes(8).toString("hex")}` : "sydney-smoke-262bbff9ab06875c";
const proofPath = `/v1/receivables/${receivableId}/proofs`;
const { json: health } = await request("/healthz", 200, { authenticated: false });
assert.deepEqual(health, { status: "ok", cluster: "devnet" });
await request(proofPath, 401, { authenticated: false });
const expectedSamples = publish ? samples : samples.slice(0, 2);

if (publish) {
  for (const [index, sample] of expectedSamples.entries()) {
    const eventId = `${receivableId}-${sample.id}`;
    const body = {
      schemaVersion: 1,
      event: {
        eventId, receivableId, type: sample.type, sequence: index + 1,
        confirmedAt: new Date().toISOString(), amountKrw: sample.amountKrw, balanceAfterKrw: sample.balanceAfterKrw,
      },
      salt: randomBytes(32).toString("hex"),
    };
    const accepted = await request("/v1/events", 202, { body });
    assert.equal(accepted.json.status, "pending");
    const statusPath = `/v1/events/${eventId}`;
    assert.equal(accepted.headers.get("location"), statusPath);
    const finalized = await waitForFinalized(statusPath);
    assert.equal(typeof finalized.transactionId, "string");
    const retried = await request("/v1/events", 200, { body });
    assert.equal(retried.json.transactionId, finalized.transactionId);
    const conflictingBody = { ...body, salt: randomBytes(32).toString("hex") };
    const conflict = await request("/v1/events", 409, { body: conflictingBody });
    assert.equal(conflict.json.error, "event_conflict");
    console.log(`접수·최종 확정·재전송 검증 ${sample.label}`);
  }
}

const { json: listing } = await request(proofPath, 200);
assert.equal(listing.cluster, "devnet");
assert.equal(listing.receivableId, receivableId);
assert.equal(listing.proofs.length, expectedSamples.length);
for (const [index, { receipt, memo, slot }] of listing.proofs.entries()) {
  const { type, amountKrw, balanceAfterKrw, label } = expectedSamples[index];
  assert.equal(receipt.event.receivableId, receivableId);
  assert.equal(receipt.event.sequence, index + 1);
  assert.equal(receipt.event.type, type);
  assert.equal(receipt.event.amountKrw, amountKrw);
  assert.equal(receipt.event.balanceAfterKrw, balanceAfterKrw);
  assert(memo.startsWith(`fishcredit:v2 | ${label} (${type}) | 순번 ${index + 1} | `));
  assert.match(memo, /sha256=[a-f0-9]{64}$/);
  const { json: verified } = await request("/v1/proofs/verify", 200, { body: receipt });
  assert.equal(verified.verified, true);
  assert.equal(verified.issuer, listing.issuer);
  assert.equal(verified.transactionId, receipt.transactionId);
  assert.equal(verified.memo, memo);
  assert.equal(verified.slot, slot);
  console.log(`해시 검증 ${label} https://explorer.solana.com/tx/${receipt.transactionId}?cluster=devnet`);
}

const { receipt } = listing.proofs[1];
const tampered = { ...receipt, event: { ...receipt.event, amountKrw: "3000001" } };
const { json: rejection } = await request("/v1/proofs/verify", 422, { body: tampered });
assert.equal(rejection.error, "proof_mismatch");
console.log(`통과 ${receivableId} · 증빙 ${listing.proofs.length}건 검증 · 금액 변경 422`);
