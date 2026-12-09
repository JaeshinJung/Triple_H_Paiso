import assert from "node:assert/strict";
import test from "node:test";
import { MEMO_PROGRAM_ADDRESS } from "@solana-program/memo";
import { getBase58Decoder } from "@solana/kit";
import { makeMemo, verifyDemoPair, verifyMemo, type FinalizedTransaction, type Receipt } from "./proof.js";

const award: Receipt = {
  schemaVersion: 1,
  event: {
    eventId: "award-1",
    receivableId: "receivable-1",
    type: "AWARD_CONFIRMED",
    sequence: 1,
    confirmedAt: "2026-11-27T00:00:00.000Z",
    amountKrw: "3500000",
    balanceAfterKrw: "3500000",
  },
  salt: "01".repeat(32),
  transactionId: "award-signature",
};
const repayment: Receipt = {
  ...award,
  event: {
    ...award.event,
    eventId: "repayment-1",
    type: "REPAYMENT_CONFIRMED",
    sequence: 2,
    confirmedAt: "2026-11-27T00:00:01.000Z",
    amountKrw: "3000000",
    balanceAfterKrw: "500000",
  },
  salt: "02".repeat(32),
  transactionId: "repayment-signature",
};
const issuer = "trusted-issuer";
const hash = "eef36a29e57daa94e8d59ade51cd382019e2bb0af58037ae9982ae166702dcd2";
const memo = `fishcredit:v2 | 낙찰 확정 (AWARD_CONFIRMED) | 순번 1 | sha256=${hash}`;
const memoInstruction = {
  programIdIndex: 1,
  accounts: [0],
  data: getBase58Decoder().decode(Buffer.from(memo, "utf8")),
};
const message = {
  accountKeys: [issuer, MEMO_PROGRAM_ADDRESS],
  header: { numRequiredSignatures: 1 },
  instructions: [memoInstruction],
};
const finalizedAward: FinalizedTransaction = {
  meta: { err: null },
  transaction: { signatures: [award.transactionId], message },
};

test("commits to the canonical event and salt and detects a modified amount", () => {
  assert.equal(makeMemo(award), memo);
  assert.equal(verifyMemo(award, finalizedAward, issuer), memo);
  const changed = { ...award, event: { ...award.event, amountKrw: "3500001" } };
  assert.throws(() => verifyMemo(changed, finalizedAward, issuer), /Memo hash mismatch/);
});

test("verifies earlier hash-only memos and rejects an altered v2 label", () => {
  function withMemo(text: string): FinalizedTransaction {
    const instruction = { ...memoInstruction, data: getBase58Decoder().decode(Buffer.from(text, "utf8")) };
    return {
      ...finalizedAward,
      transaction: { ...finalizedAward.transaction, message: { ...message, instructions: [instruction] } },
    };
  }
  const legacy = `fishcredit:v1:${hash}`;
  assert.equal(makeMemo(award, 1), legacy);
  assert.equal(verifyMemo(award, withMemo(legacy), issuer), legacy);
  assert.throws(
    () => verifyMemo(award, withMemo(memo.replace("낙찰 확정", "완납 확정")), issuer),
    /Memo hash mismatch/,
  );
});

test("distinguishes partial repayment and payoff in the public memo", () => {
  assert.match(makeMemo(repayment), /^fishcredit:v2 \| 부분상환 확정 \(REPAYMENT_CONFIRMED\) \| 순번 2 \| sha256=[0-9a-f]{64}$/);
  const payoff = { ...repayment, event: { ...repayment.event, amountKrw: "3500000", balanceAfterKrw: "0" } };
  assert.match(makeMemo(payoff), /^fishcredit:v2 \| 완납 확정 \(REPAYMENT_CONFIRMED\) \| 순번 2 \| sha256=[0-9a-f]{64}$/);
});

test("requires successful execution and the trusted signer on the Memo instruction", () => {
  assert.throws(() => verifyMemo(award, finalizedAward, "another-issuer"), /did not sign/);
  const memoWithoutIssuer = { ...memoInstruction, accounts: [] };
  const unsignedMemo = {
    ...finalizedAward,
    transaction: { ...finalizedAward.transaction, message: { ...message, instructions: [memoWithoutIssuer] } },
  };
  assert.throws(() => verifyMemo(award, unsignedMemo, issuer), /Memo instruction/);
  assert.throws(
    () => verifyMemo(award, { ...finalizedAward, meta: { err: "InstructionError" } }, issuer),
    /execution was unsuccessful/,
  );
});

test("requires distinct ordered events for one receivable with a consistent partial repayment", () => {
  assert.doesNotThrow(() => verifyDemoPair([award, repayment]));
  const unrelated = { ...repayment, event: { ...repayment.event, receivableId: "other" } };
  assert.throws(() => verifyDemoPair([award, unrelated]), /same receivable/);
  const wrongBalance = { ...repayment, event: { ...repayment.event, balanceAfterKrw: "500001" } };
  assert.throws(() => verifyDemoPair([award, wrongBalance]), /Inconsistent/);
  assert.throws(() => verifyDemoPair([repayment, award]), /in order/);
});
