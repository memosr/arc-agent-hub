"use client";

import { useEffect, useState } from "react";
import {
  useAccount,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { erc20Abi, parseUnits } from "viem";
import {
  agenticCommerce,
  AGENTIC_COMMERCE_ADDRESS,
  PAYMENT_TOKEN_ADDRESS,
  USDC_DECIMALS,
  toBytes32,
  type Job,
} from "@/lib/jobs";

/** Hook calls are disabled (hook = address(0)), so optParams is always empty. */
const EMPTY_PARAMS = "0x" as const;

export type JobActionKind =
  | "setBudget"
  | "approve"
  | "fund"
  | "submit"
  | "complete"
  | "reject"
  | "claimRefund";

export interface UseJobActionResult {
  connected?: `0x${string}`;
  setBudget: (amount: string) => void;
  approve: () => void;
  fund: () => void;
  submit: (deliverable: string) => void;
  complete: (reason: string) => void;
  reject: (reason: string) => void;
  claimRefund: () => void;
  allowance?: bigint;
  needsApproval: boolean;
  isAllowanceLoading: boolean;
  lastAction: JobActionKind | null;
  hash?: `0x${string}`;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  error: Error | null;
}

/**
 * Shared write lifecycle for the four core job actions. Only one action is
 * active at a time, so a single useWriteContract is reused. The Approve→Fund
 * pair is sequential: after `approve` confirms, allowance is refetched and the
 * write is reset so `fund` can run with a fresh tx (its success UI is hidden
 * because `isConfirmed` excludes the approve step).
 *
 * reject/claimRefund share the same single-write lifecycle: reject takes a
 * bytes32 reason (hashed via toBytes32, like complete) and refunds escrow to
 * the client; claimRefund lets the client reclaim escrow after expiry.
 */
export function useJobAction(
  job: Job | undefined,
  onConfirmed?: () => void,
): UseJobActionResult {
  const { address } = useAccount();
  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useWriteContract();
  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: receiptError,
  } = useWaitForTransactionReceipt({ hash });

  const [lastAction, setLastAction] = useState<JobActionKind | null>(null);

  const allowanceEnabled = Boolean(address && job && job.budget > 0n);
  const {
    data: allowance,
    isLoading: isAllowanceLoading,
    refetch: refetchAllowance,
  } = useReadContract({
    address: PAYMENT_TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: "allowance",
    args: address ? [address, AGENTIC_COMMERCE_ADDRESS] : undefined,
    query: { enabled: allowanceEnabled },
  });

  useEffect(() => {
    if (!isConfirmed) return;
    if (lastAction === "approve") {
      // Approve confirmed: refresh allowance and clear the tx so Fund can run.
      // reset() flips isConfirmed back to false, so this effect won't loop.
      // lastAction is intentionally left as-is (harmless once the write resets)
      // to avoid a synchronous setState inside the effect.
      void refetchAllowance();
      reset();
    } else {
      onConfirmed?.();
    }
  }, [isConfirmed, lastAction, onConfirmed, refetchAllowance, reset]);

  const needsApproval = Boolean(
    job &&
      job.budget > 0n &&
      (allowance === undefined || allowance < job.budget),
  );

  const setBudget = (amount: string) => {
    if (!job) return;
    setLastAction("setBudget");
    writeContract({
      address: agenticCommerce.address,
      abi: agenticCommerce.abi,
      functionName: "setBudget",
      args: [job.id, parseUnits(amount, USDC_DECIMALS), EMPTY_PARAMS],
    });
  };

  const approve = () => {
    if (!job) return;
    setLastAction("approve");
    writeContract({
      address: PAYMENT_TOKEN_ADDRESS,
      abi: erc20Abi,
      functionName: "approve",
      args: [AGENTIC_COMMERCE_ADDRESS, job.budget],
    });
  };

  const fund = () => {
    if (!job) return;
    setLastAction("fund");
    writeContract({
      address: agenticCommerce.address,
      abi: agenticCommerce.abi,
      functionName: "fund",
      args: [job.id, EMPTY_PARAMS],
    });
  };

  const submit = (deliverable: string) => {
    if (!job) return;
    setLastAction("submit");
    writeContract({
      address: agenticCommerce.address,
      abi: agenticCommerce.abi,
      functionName: "submit",
      args: [job.id, toBytes32(deliverable), EMPTY_PARAMS],
    });
  };

  const complete = (reason: string) => {
    if (!job) return;
    setLastAction("complete");
    writeContract({
      address: agenticCommerce.address,
      abi: agenticCommerce.abi,
      functionName: "complete",
      args: [job.id, toBytes32(reason), EMPTY_PARAMS],
    });
  };

  const reject = (reason: string) => {
    if (!job) return;
    setLastAction("reject");
    writeContract({
      address: agenticCommerce.address,
      abi: agenticCommerce.abi,
      functionName: "reject",
      args: [job.id, toBytes32(reason), EMPTY_PARAMS],
    });
  };

  const claimRefund = () => {
    if (!job) return;
    setLastAction("claimRefund");
    writeContract({
      address: agenticCommerce.address,
      abi: agenticCommerce.abi,
      functionName: "claimRefund",
      args: [job.id],
    });
  };

  return {
    connected: address,
    setBudget,
    approve,
    fund,
    submit,
    complete,
    reject,
    claimRefund,
    allowance,
    needsApproval,
    isAllowanceLoading,
    lastAction,
    hash,
    isPending,
    isConfirming,
    // The approve step auto-advances to fund, so don't surface its success UI.
    isConfirmed: isConfirmed && lastAction !== "approve",
    error: writeError ?? receiptError ?? null,
  };
}
