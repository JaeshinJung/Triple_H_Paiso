import { createHash } from "node:crypto";
import canonicalize from "canonicalize";
import { MEMO_PROGRAM_ADDRESS } from "@solana-program/memo";
import { getBase58Encoder } from "@solana/kit";

export type ReceivableEvent = {
  eventId: string;
  receivableId: string;
  type: "AWARD_CONFIRMED" | "REPAYMENT_CONFIRMED";
  sequence: number;
  confirmedAt: string;
  amountKrw: string;
  balanceAfterKrw: string;
};

export type Commitment = {
  schemaVersion: 1;
  event: ReceivableEvent;
  salt: string;
};

export type Receipt = Commitment & { transactionId: string };

export type FinalizedTransaction = {
  meta: { err: unknown } | null;
  transaction: {
    signatures: readonly string[];
    message: {
      accountKeys: readonly string[];
      header: { numRequiredSignatures: number };
      instructions: readonly {
        programIdIndex: number;
        accounts: readonly number[];
        data: string;
      }[];
    };
  };
};

const amountPattern = /^(?:0|[1-9][0-9]*)$/;
const saltPattern = /^[a-f0-9]{64}$/;
const utcTimestamp = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;

export function isIdentifier(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isKrw(value: unknown): value is string {
  return typeof value === "string" && amountPattern.test(value);
}

function isUtcTimestamp(value: unknown): value is string {
  return typeof value === "string" &&
    utcTimestamp.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value;
}

export function isCommitment(value: unknown): value is Commitment {
  if (!isObject(value) || value.schemaVersion !== 1 ||
      typeof value.salt !== "string" || !saltPattern.test(value.salt) || !isObject(value.event)) {
    return false;
  }
  const { eventId, receivableId, type, sequence, confirmedAt, amountKrw, balanceAfterKrw } = value.event;
  if (Object.keys(value.event).length !== 7 ||
      !isIdentifier(eventId) || !isIdentifier(receivableId) || !isUtcTimestamp(confirmedAt) ||
      !isKrw(amountKrw) || amountKrw === "0" || !isKrw(balanceAfterKrw)) {
    return false;
  }
  return (type === "AWARD_CONFIRMED" && sequence === 1 && amountKrw === balanceAfterKrw) ||
    (type === "REPAYMENT_CONFIRMED" && typeof sequence === "number" &&
      Number.isSafeInteger(sequence) && sequence >= 2);
}

export function makeMemo(commitment: Commitment, format: 1 | 2 = 2): string {
  const { schemaVersion, event, salt } = commitment;
  if (schemaVersion !== 1 || typeof salt !== "string" || !saltPattern.test(salt)) {
    throw new Error("Unsupported commitment version or invalid salt");
  }
  const encoded = canonicalize({ schemaVersion, event, salt });
  if (encoded === undefined) throw new Error("Event could not be canonicalized");
  const hash = createHash("sha256").update(encoded, "utf8").digest("hex");
  if (format === 1) return `fishcredit:v1:${hash}`;

  let label = "부분상환 확정";
  if (event.type === "AWARD_CONFIRMED") label = "낙찰 확정";
  else if (event.balanceAfterKrw === "0") label = "완납 확정";
  return `fishcredit:v2 | ${label} (${event.type}) | 순번 ${event.sequence} | sha256=${hash}`;
}

export function verifyDemoPair(commitments: readonly Commitment[]): void {
  if (commitments.length !== 2) throw new Error("Expected exactly two events");
  const [award, repayment] = commitments.map(({ event }) => event);
  if (
    award.type !== "AWARD_CONFIRMED" ||
    repayment.type !== "REPAYMENT_CONFIRMED" ||
    award.sequence !== 1 ||
    repayment.sequence !== 2 ||
    typeof award.receivableId !== "string" ||
    award.receivableId.length === 0 ||
    award.receivableId !== repayment.receivableId ||
    typeof award.eventId !== "string" ||
    typeof repayment.eventId !== "string" ||
    !award.eventId ||
    !repayment.eventId ||
    award.eventId === repayment.eventId
  ) {
    throw new Error("Expected a distinct award and repayment in order for the same receivable");
  }
  for (const { confirmedAt, amountKrw, balanceAfterKrw } of [award, repayment]) {
    if (!isUtcTimestamp(confirmedAt) || !isKrw(amountKrw) || !isKrw(balanceAfterKrw)) {
      throw new Error("Expected UTC timestamps and integer KRW strings");
    }
  }
  const principal = BigInt(award.amountKrw);
  const paid = BigInt(repayment.amountKrw);
  if (
    repayment.confirmedAt < award.confirmedAt ||
    principal !== BigInt(award.balanceAfterKrw) ||
    paid <= 0n ||
    paid >= principal ||
    principal - paid !== BigInt(repayment.balanceAfterKrw)
  ) {
    throw new Error("Inconsistent award and partial repayment");
  }
  if (commitments[0].salt === commitments[1].salt) {
    throw new Error("Expected separate salts for the two events");
  }
}

export function verifyMemo(
  receipt: Receipt,
  tx: FinalizedTransaction,
  trustedIssuer: string,
): string {
  if (tx.meta?.err !== null) throw new Error("Transaction execution was unsuccessful");
  const { signatures, message } = tx.transaction;
  if (signatures[0] !== receipt.transactionId) throw new Error("Unexpected transaction ID");

  const issuerIndex = message.accountKeys.indexOf(trustedIssuer);
  if (
    issuerIndex < 0 ||
    issuerIndex >= message.header.numRequiredSignatures ||
    !signatures[issuerIndex]
  ) {
    throw new Error("Trusted issuer did not sign the transaction");
  }
  const memos = message.instructions.filter(
    ({ programIdIndex }) => message.accountKeys[programIdIndex] === MEMO_PROGRAM_ADDRESS,
  );
  if (memos.length !== 1 || !memos[0].accounts.includes(issuerIndex)) {
    throw new Error("Expected one Memo instruction with the trusted issuer as a signer");
  }
  const expected = makeMemo(receipt);
  const actual = Buffer.from(getBase58Encoder().encode(memos[0].data));
  if (actual.equals(Buffer.from(expected, "utf8"))) return expected;
  const legacy = makeMemo(receipt, 1);
  if (actual.equals(Buffer.from(legacy, "utf8"))) return legacy;
  throw new Error("Memo hash mismatch");
}
