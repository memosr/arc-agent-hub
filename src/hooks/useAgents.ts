"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { formatUnits, zeroAddress } from "viem";
import {
  identityRegistry,
  reputationRegistry,
  transferEvent,
} from "@/lib/contracts";
import { fetchAgentMetadata, type AgentMetadata } from "@/lib/ipfs";

/** eth_getLogs window — Arc nodes cap ranges around ~10k blocks. */
const BLOCK_WINDOW = 10_000n;
/** Cap rendered cards; the registry holds hundreds of thousands of agents. */
const MAX_AGENTS = 30;

export interface AgentReputation {
  count: bigint;
  /** Human-readable summary value, decimals already applied. */
  value: string;
  decimals: number;
}

export interface Agent {
  tokenId: bigint;
  owner: `0x${string}`;
  tokenURI: string;
  metadata: AgentMetadata | null;
  reputation: AgentReputation | null;
}

export function useAgents(): UseQueryResult<Agent[], Error> {
  const client = usePublicClient();

  return useQuery({
    queryKey: ["agents", client?.chain.id],
    enabled: Boolean(client),
    staleTime: 30_000,
    queryFn: async ({ signal }): Promise<Agent[]> => {
      if (!client) throw new Error("No RPC client available");

      const latest = await client.getBlockNumber();
      const fromBlock = latest > BLOCK_WINDOW ? latest - BLOCK_WINDOW : 0n;

      // Mints only: Transfer from the zero address.
      const logs = await client.getLogs({
        address: identityRegistry.address,
        event: transferEvent,
        args: { from: zeroAddress },
        fromBlock,
        toBlock: latest,
      });

      // Newest first, de-duplicated by tokenId, capped.
      const seen = new Set<bigint>();
      const tokenIds: bigint[] = [];
      for (const log of [...logs].reverse()) {
        const tokenId = log.args.tokenId;
        if (tokenId === undefined || seen.has(tokenId)) continue;
        seen.add(tokenId);
        tokenIds.push(tokenId);
        if (tokenIds.length >= MAX_AGENTS) break;
      }

      if (tokenIds.length === 0) return [];

      // One multicall: tokenURI + ownerOf + getSummary per agent.
      const contracts = tokenIds.flatMap((tokenId) => [
        {
          address: identityRegistry.address,
          abi: identityRegistry.abi,
          functionName: "tokenURI",
          args: [tokenId],
        } as const,
        {
          address: identityRegistry.address,
          abi: identityRegistry.abi,
          functionName: "ownerOf",
          args: [tokenId],
        } as const,
        {
          address: reputationRegistry.address,
          abi: reputationRegistry.abi,
          functionName: "getSummary",
          args: [tokenId, [], "", ""],
        } as const,
      ]);

      const results = await client.multicall({ contracts, allowFailure: true });

      // Off-chain metadata reads run in parallel; failures fall back to URI.
      return Promise.all(
        tokenIds.map(async (tokenId, i): Promise<Agent> => {
          const uriRes = results[i * 3];
          const ownerRes = results[i * 3 + 1];
          const repRes = results[i * 3 + 2];

          const tokenURI =
            uriRes.status === "success" ? (uriRes.result as string) : "";
          const owner =
            ownerRes.status === "success"
              ? (ownerRes.result as `0x${string}`)
              : zeroAddress;

          let reputation: AgentReputation | null = null;
          if (repRes.status === "success") {
            const [count, summaryValue, summaryDecimals] = repRes.result as [
              bigint,
              bigint,
              number,
            ];
            reputation = {
              count,
              value: formatUnits(summaryValue, summaryDecimals),
              decimals: summaryDecimals,
            };
          }

          const metadata = tokenURI
            ? await fetchAgentMetadata(tokenURI, signal)
            : null;

          return { tokenId, owner, tokenURI, metadata, reputation };
        }),
      );
    },
  });
}
