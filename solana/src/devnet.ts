import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import {
  appendTransactionMessageInstruction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  signature,
  type Base64EncodedWireTransaction,
  type KeyPairSigner,
} from "@solana/kit";
import { getAddMemoInstruction } from "@solana-program/memo";
import { makeMemo, type Commitment } from "./proof.js";

const devnetGenesisHash = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
const finalized = { commitment: "finalized" } as const;
const rpc = createSolanaRpc(process.env.FISHCREDIT_DEVNET_RPC_URL ?? "https://api.devnet.solana.com");
export type PendingTransaction = {
  transactionId: string;
  wireTransaction: Base64EncodedWireTransaction;
  lastValidBlockHeight: string;
};

export async function loadSigner(keyPath: string): Promise<KeyPairSigner> {
  const data = await readFile(keyPath, "utf8");
  return createKeyPairSignerFromBytes(Uint8Array.from(JSON.parse(data)));
}

export async function assertDevnet(): Promise<void> {
  const genesis = await rpc.getGenesisHash().send({ abortSignal: AbortSignal.timeout(15_000) });
  if (genesis !== devnetGenesisHash) throw new Error("The RPC endpoint is not Solana Devnet");
}

export function fetchFinalized(transactionId: string) {
  return rpc
    .getTransaction(signature(transactionId), {
      ...finalized,
      encoding: "json",
      maxSupportedTransactionVersion: 0,
    })
    .send({ abortSignal: AbortSignal.timeout(15_000) });
}

export async function signMemo(commitment: Commitment, signer: KeyPairSigner): Promise<PendingTransaction> {
  const { value: lifetime } = await rpc
    .getLatestBlockhash(finalized)
    .send({ abortSignal: AbortSignal.timeout(15_000) });
  const withPayer = setTransactionMessageFeePayerSigner(signer, createTransactionMessage({ version: 0 }));
  const withLifetime = setTransactionMessageLifetimeUsingBlockhash(lifetime, withPayer);
  const memo = getAddMemoInstruction({ memo: makeMemo(commitment), signers: [signer] });
  const signed = await signTransactionMessageWithSigners(appendTransactionMessageInstruction(memo, withLifetime));
  return {
    transactionId: getSignatureFromTransaction(signed),
    wireTransaction: getBase64EncodedWireTransaction(signed),
    lastValidBlockHeight: lifetime.lastValidBlockHeight.toString(),
  };
}

export async function submitAndWait(pending: PendingTransaction) {
  const transactionId = signature(pending.transactionId);
  const abortSignal = AbortSignal.timeout(110_000);
  // A resumed attempt may already have landed even if the submitter lost its response.
  const existing = await fetchFinalized(transactionId);
  if (existing) return existing;
  async function attemptExpired(): Promise<boolean> {
    const height = await rpc.getBlockHeight(finalized).send({ abortSignal });
    return height > BigInt(pending.lastValidBlockHeight);
  }

  if (!(await attemptExpired())) {
    const returnedId = await rpc
      .sendTransaction(pending.wireTransaction, { encoding: "base64", preflightCommitment: "finalized", maxRetries: 12n })
      .send({ abortSignal: AbortSignal.timeout(20_000) });
    if (returnedId !== transactionId) throw new Error("RPC returned an unexpected transaction ID");
    while (!(await attemptExpired())) {
      const result = await fetchFinalized(transactionId);
      if (result) return result;
      await sleep(2_000, undefined, { signal: abortSignal });
    }
  }

  const result = await fetchFinalized(transactionId);
  if (result) return result;
  const { value: [status] } = await rpc
    .getSignatureStatuses([transactionId], { searchTransactionHistory: true })
    .send({ abortSignal });
  if (status === null) return null;
  throw new Error(`Transaction ${transactionId} has a reported status but finalized details are unavailable. Retry later.`);
}

export function getIssuerBalance(signer: KeyPairSigner) {
  return rpc.getBalance(signer.address, finalized)
    .send({ abortSignal: AbortSignal.timeout(15_000) });
}
