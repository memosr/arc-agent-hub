"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { agenticCommerce, jobCreatedEvent, type Job } from "@/lib/jobs";

/** eth_getLogs window — Arc nodes cap ranges around ~10k blocks. */
const BLOCK_WINDOW = 10_000n;
/** Cap rendered cards; the board holds hundreds of thousands of jobs. */
const MAX_JOBS = 30;

/**
 * Lists recent jobs: reads JobCreated events from the last ~10k blocks, then
 * one multicall of getJob per jobId to get current status. Mirrors useAgents.
 */
export function useJobs(): UseQueryResult<Job[], Error> {
  const client = usePublicClient();

  return useQuery({
    queryKey: ["jobs", client?.chain.id],
    enabled: Boolean(client),
    staleTime: 30_000,
    queryFn: async (): Promise<Job[]> => {
      if (!client) throw new Error("No RPC client available");

      const latest = await client.getBlockNumber();
      const fromBlock = latest > BLOCK_WINDOW ? latest - BLOCK_WINDOW : 0n;

      const logs = await client.getLogs({
        address: agenticCommerce.address,
        event: jobCreatedEvent,
        fromBlock,
        toBlock: latest,
      });

      // Newest first, de-duplicated by jobId, capped.
      const seen = new Set<bigint>();
      const jobIds: bigint[] = [];
      for (const log of [...logs].reverse()) {
        const jobId = log.args.jobId;
        if (jobId === undefined || seen.has(jobId)) continue;
        seen.add(jobId);
        jobIds.push(jobId);
        if (jobIds.length >= MAX_JOBS) break;
      }

      if (jobIds.length === 0) return [];

      const contracts = jobIds.map(
        (jobId) =>
          ({
            address: agenticCommerce.address,
            abi: agenticCommerce.abi,
            functionName: "getJob",
            args: [jobId],
          }) as const,
      );

      const results = await client.multicall({ contracts, allowFailure: true });

      const jobs: Job[] = [];
      for (const res of results) {
        if (res.status === "success" && res.result) {
          jobs.push(res.result as Job);
        }
      }
      return jobs;
    },
  });
}
