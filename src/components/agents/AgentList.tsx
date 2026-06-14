"use client";

import { useAgents } from "@/hooks/useAgents";
import { AgentCard } from "./AgentCard";

export function AgentList() {
  const { data: agents, isLoading, isError, error, refetch, isFetching } =
    useAgents();

  return (
    <section>
      <div className="flex items-end justify-between">
        <div>
          <p className="eyebrow">Step 03</p>
          <h2 className="mt-1 text-xl font-semibold text-text">Recent agents</h2>
          <p className="mt-1 text-sm text-muted">
            Mints from the last ~10,000 blocks of the IdentityRegistry.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:border-border-strong disabled:opacity-50"
        >
          {isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="mt-5">
        {isLoading ? (
          <SkeletonGrid />
        ) : isError ? (
          <ErrorState message={error?.message} onRetry={() => refetch()} />
        ) : !agents || agents.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {agents.map((agent) => (
              <AgentCard key={agent.tokenId.toString()} agent={agent} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-64 animate-pulse rounded-xl border border-border bg-surface/50"
        />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface/40 p-10 text-center">
      <p className="text-sm text-muted">
        No agents minted in the recent block window. Register the first one
        above.
      </p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-xl border border-danger/40 bg-danger/10 p-6 text-center">
      <p className="text-sm text-danger">
        Failed to load agents{message ? `: ${message.split("\n")[0]}` : "."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-lg border border-danger/50 px-4 py-2 text-sm text-danger hover:bg-danger/10"
      >
        Try again
      </button>
    </div>
  );
}
