"use client";

import { useReadContract } from "wagmi";
import { agenticCommerce, type Job } from "@/lib/jobs";

interface UseJobResult {
  job: Job | undefined;
  /** A non-existent jobId returns a zero-struct (id === 0n) rather than reverting. */
  notFound: boolean;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  isFetching: boolean;
  refetch: () => void;
}

/** Reads a single job via getJob. Exposes refetch so actions can refresh it. */
export function useJob(jobId: bigint | undefined): UseJobResult {
  const query = useReadContract({
    address: agenticCommerce.address,
    abi: agenticCommerce.abi,
    functionName: "getJob",
    args: jobId !== undefined ? [jobId] : undefined,
    query: { enabled: jobId !== undefined },
  });

  const job = query.data as Job | undefined;

  return {
    job,
    notFound: job !== undefined && job.id === 0n,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    isFetching: query.isFetching,
    refetch: () => {
      void query.refetch();
    },
  };
}
