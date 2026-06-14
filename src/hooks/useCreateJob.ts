"use client";

import { useEffect } from "react";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { parseEventLogs, zeroAddress } from "viem";
import { agenticCommerce, agenticCommerceAbi } from "@/lib/jobs";

export interface CreateJobArgs {
  provider: `0x${string}`;
  evaluator: `0x${string}`;
  /** Absolute unix timestamp (seconds). Contract requires > now + 5 minutes. */
  expiredAt: bigint;
  description: string;
}

interface UseCreateJobResult {
  createJob: (args: CreateJobArgs) => void;
  reset: () => void;
  hash?: `0x${string}`;
  jobId?: bigint;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  error: Error | null;
}

/**
 * Calls createJob(provider, evaluator, expiredAt, description, hook=0x0),
 * waits for the receipt, and decodes the new jobId from the JobCreated event.
 * hook is the zero address, which is whitelisted on-chain (the no-hook case).
 */
export function useCreateJob(onSuccess?: () => void): UseCreateJobResult {
  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: receiptError,
  } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    if (isConfirmed) onSuccess?.();
  }, [isConfirmed, onSuccess]);

  const jobId = receipt
    ? parseEventLogs({
        abi: agenticCommerceAbi,
        eventName: "JobCreated",
        logs: receipt.logs,
      })[0]?.args.jobId
    : undefined;

  const createJob = ({
    provider,
    evaluator,
    expiredAt,
    description,
  }: CreateJobArgs) => {
    writeContract({
      address: agenticCommerce.address,
      abi: agenticCommerce.abi,
      functionName: "createJob",
      args: [provider, evaluator, expiredAt, description, zeroAddress],
    });
  };

  return {
    createJob,
    reset,
    hash,
    jobId,
    isPending,
    isConfirming,
    isConfirmed,
    error: writeError ?? receiptError ?? null,
  };
}
