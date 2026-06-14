"use client";

import { useEffect } from "react";
import {
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { parseEventLogs } from "viem";
import { identityRegistry, identityRegistryAbi } from "@/lib/contracts";

interface UseRegisterAgentResult {
  register: (metadataURI: string) => void;
  reset: () => void;
  hash?: `0x${string}`;
  agentId?: bigint;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  error: Error | null;
}

/**
 * Calls IdentityRegistry.register(metadataURI), waits for the receipt, and
 * decodes the minted agentId from the Transfer event in the receipt logs.
 *
 * onSuccess fires once the tx is confirmed (used to refetch the agent list).
 */
export function useRegisterAgent(onSuccess?: () => void): UseRegisterAgentResult {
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

  const agentId = receipt
    ? parseEventLogs({
        abi: identityRegistryAbi,
        eventName: "Transfer",
        logs: receipt.logs,
      })[0]?.args.tokenId
    : undefined;

  const register = (metadataURI: string) => {
    writeContract({
      address: identityRegistry.address,
      abi: identityRegistry.abi,
      functionName: "register",
      args: [metadataURI],
    });
  };

  return {
    register,
    reset,
    hash,
    agentId,
    isPending,
    isConfirming,
    isConfirmed,
    error: writeError ?? receiptError ?? null,
  };
}
