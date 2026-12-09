import { createHash, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { signature } from "@solana/kit";
import type { PendingTransaction } from "./devnet.js";
import {
  isCommitment,
  isIdentifier,
  verifyMemo,
  type Commitment,
  type FinalizedTransaction,
  type Receipt,
} from "./proof.js";
import type { ProofStore } from "./proof-store.js";

type FinalizedRecord = FinalizedTransaction & { slot: bigint };

type Chain = {
  issuer: string;
  sign(commitment: Commitment): Promise<PendingTransaction>;
  submitAndWait(attempt: PendingTransaction): Promise<FinalizedRecord | null>;
  fetchFinalized(transactionId: string): Promise<FinalizedRecord | null>;
};

class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(code);
  }
}

const maxBodySize = 16 * 1024;
const guide = readFileSync(new URL("./guide.html", import.meta.url));
const demoScript = readFileSync(new URL("./demo-check.js", import.meta.url));
const demoReceivableId = "sydney-smoke-262bbff9ab06875c";

function json(response: ServerResponse, status: number, body: object): void {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  if (request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ApiError(415, "json_required");
  }
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxBodySize) throw new ApiError(413, "body_too_large");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError(400, "invalid_json");
  }
}

function statusOf(row: NonNullable<ReturnType<ProofStore["get"]>>) {
  return {
    eventId: row.event_id,
    status: row.transaction_id ? "finalized" : "pending",
    transactionId: row.transaction_id,
    slot: row.slot,
    lastError: row.last_error,
  };
}

function parseReceipt(value: unknown): Receipt {
  if (!isCommitment(value) || Object.keys(value).length !== 4 ||
      !("transactionId" in value) || typeof value.transactionId !== "string") {
    throw new ApiError(400, "invalid_receipt");
  }
  try {
    return { ...value, transactionId: signature(value.transactionId) };
  } catch {
    throw new ApiError(400, "invalid_transaction_id");
  }
}

export function createProofApi(store: ProofStore, chain: Chain, token: string, pollInterval = 1000) {
  const expectedToken = createHash("sha256").update(`Bearer ${token}`).digest();
  const proofSource = { cluster: "devnet", issuer: chain.issuer };

  async function findFinalized(transactionId: string): Promise<FinalizedRecord> {
    let result;
    try {
      result = await chain.fetchFinalized(transactionId);
    } catch {
      throw new ApiError(503, "chain_unavailable");
    }
    if (!result) throw new ApiError(404, "finalized_transaction_not_found");
    return result;
  }

  function verifyReceipt(receipt: Receipt, result: FinalizedRecord): string {
    try {
      return verifyMemo(receipt, result, chain.issuer);
    } catch {
      throw new ApiError(422, "proof_mismatch");
    }
  }

  async function runDemo() {
    // The public page runs these two pre-published synthetic receipts only.
    const [award, repayment] = store.proofs(demoReceivableId).map(({ receipt }) => receipt);
    if (award?.event.type !== "AWARD_CONFIRMED" || repayment?.event.type !== "REPAYMENT_CONFIRMED" ||
        repayment.event.sequence !== 2 || repayment.event.amountKrw !== "3000000") {
      throw new ApiError(404, "demo_samples_unavailable");
    }
    const [awardTx, repaymentTx] = await Promise.all([
      findFinalized(award.transactionId),
      findFinalized(repayment.transactionId),
    ]);
    verifyReceipt(award, awardTx);
    verifyReceipt(repayment, repaymentTx);

    const modified = { ...repayment, event: { ...repayment.event, amountKrw: "3000001" } };
    let modifiedStatus = 200;
    try {
      verifyReceipt(modified, repaymentTx);
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== "proof_mismatch") throw error;
      modifiedStatus = error.status;
    }
    return { cluster: "devnet", checkedAt: new Date().toISOString(), awardStatus: 200, repaymentStatus: 200, modifiedStatus };
  }

  let demoCheck: { result: ReturnType<typeof runDemo>; refreshAt: number } | undefined;
  function checkDemo() {
    if (!demoCheck || Date.now() >= demoCheck.refreshAt) {
      // Concurrent browser requests share two RPC lookups and reuse the result for five seconds.
      const check = { result: runDemo(), refreshAt: Infinity };
      demoCheck = check;
      const expire = () => { check.refreshAt = Date.now() + 5000; };
      void check.result.then(expire, expire);
    }
    return demoCheck.result;
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const path = request.url?.split("?")[0] ?? "";
    if (request.method === "GET" || request.method === "HEAD") {
      if (path === "/" || path === "/guide" || path === "/demo/check.js") {
        const isGuide = path !== "/demo/check.js";
        const body = isGuide ? guide : demoScript;
        response.writeHead(200, {
          "Content-Type": isGuide ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8",
          "Content-Length": body.byteLength,
          "Cache-Control": "no-store",
          "Content-Security-Policy": "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
          "X-Content-Type-Options": "nosniff",
        });
        response.end(request.method === "HEAD" ? undefined : body);
        return;
      }
      if (path === "/healthz") return json(response, 200, { status: "ok", cluster: "devnet" });
    }
    if (request.method === "GET" && request.url === "/demo/verify") {
      return json(response, 200, await checkDemo());
    }

    const auth = createHash("sha256").update(request.headers.authorization ?? "").digest();
    if (!timingSafeEqual(auth, expectedToken)) {
      response.setHeader("WWW-Authenticate", "Bearer");
      throw new ApiError(401, "unauthorized");
    }

    if (request.method === "POST" && path === "/v1/events") {
      const body = await readJson(request);
      if (!isCommitment(body) || Object.keys(body).length !== 3) {
        throw new ApiError(400, "invalid_commitment");
      }
      const row = store.enqueue(body);
      if (!row) throw new ApiError(409, "event_conflict");
      response.setHeader("Location", `/v1/events/${row.event_id}`);
      return json(response, row.transaction_id ? 200 : 202, statusOf(row));
    }

    const event = path.match(/^\/v1\/events\/([^/]+)$/);
    if (request.method === "GET" && event && isIdentifier(event[1])) {
      const row = store.get(event[1]);
      if (!row) throw new ApiError(404, "event_not_found");
      return json(response, 200, statusOf(row));
    }

    const receivable = path.match(/^\/v1\/receivables\/([^/]+)\/proofs$/);
    if (request.method === "GET" && receivable && isIdentifier(receivable[1])) {
      const proofs = store.proofs(receivable[1]);
      return json(response, 200, { ...proofSource, receivableId: receivable[1], proofs });
    }

    if (request.method === "POST" && path === "/v1/proofs/verify") {
      const receipt = parseReceipt(await readJson(request));
      const result = await findFinalized(receipt.transactionId);
      const memo = verifyReceipt(receipt, result);
      return json(response, 200, {
        ...proofSource, verified: true, transactionId: receipt.transactionId, slot: result.slot.toString(), memo,
      });
    }

    throw new ApiError(404, "route_not_found");
  }

  const server = createServer({ requestTimeout: 15_000 }, (request, response) => {
    void handle(request, response).catch((error: unknown) => {
      request.resume();
      const known = error instanceof ApiError;
      if (!known) console.error("FishCredit proof API request failed");
      json(response, known ? error.status : 500, { error: known ? error.code : "internal_error" });
    });
  });

  async function publishNext(): Promise<void> {
    const row = store.next();
    if (!row) return;
    const commitment: Commitment = JSON.parse(row.commitment);
    let savedAttempt = row.attempt;
    let result;
    let transactionId;
    try {
      const attempt: PendingTransaction = savedAttempt === null ? await chain.sign(commitment) : JSON.parse(savedAttempt);
      if (savedAttempt === null) {
        const serialized = JSON.stringify(attempt);
        if (!store.saveAttempt(row.event_id, serialized)) return;
        savedAttempt = serialized;
      }
      transactionId = attempt.transactionId;
      result = await chain.submitAndWait(attempt);
    } catch {
      // A lost RPC response can happen after submission. Keep the same signed transaction for retry.
      store.retry(row.event_id, savedAttempt, "chain_unavailable");
      return;
    }
    if (!result || (result.meta && result.meta.err !== null)) {
      store.retry(row.event_id, savedAttempt, result ? "transaction_failed" : "attempt_expired", true);
      return;
    }
    let memo;
    try {
      memo = verifyMemo({ ...commitment, transactionId }, result, chain.issuer);
    } catch {
      store.retry(row.event_id, savedAttempt, "proof_mismatch");
      return;
    }
    store.finalize(row.event_id, savedAttempt, transactionId, result.slot.toString(), memo);
  }

  let inFlight: Promise<void> | undefined;
  const worker = setInterval(() => {
    if (inFlight) return;
    inFlight = publishNext()
      .catch(() => console.error("FishCredit proof worker could not update its queue"))
      .finally(() => { inFlight = undefined; });
  }, pollInterval).unref();

  return {
    server,
    async stopWorker() {
      clearInterval(worker);
      await inFlight;
    },
  };
}
