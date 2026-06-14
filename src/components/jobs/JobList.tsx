"use client";

import { useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { useJobs } from "@/hooks/useJobs";
import type { Job } from "@/lib/jobs";
import { JobCard } from "./JobCard";

type View = "mine" | "all";

/** True when the connected wallet is the client, provider, or evaluator. */
function involvesAddress(job: Job, address: `0x${string}`): boolean {
  const me = address.toLowerCase();
  return (
    job.client.toLowerCase() === me ||
    job.provider.toLowerCase() === me ||
    job.evaluator.toLowerCase() === me
  );
}

export function JobList() {
  const { address, isConnected } = useAccount();
  const {
    data: jobs,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useJobs();

  const [view, setView] = useState<View>("mine");

  // Keep the full ~10k-block scan; only the rendered slice is filtered here.
  const visibleJobs = useMemo(() => {
    if (!jobs) return undefined;
    if (view === "all" || !address) return jobs;
    return jobs.filter((job) => involvesAddress(job, address));
  }, [jobs, view, address]);

  const showWalletPrompt = view === "mine" && !isConnected;

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Board</p>
          <h2 className="mt-1 text-xl font-semibold text-text">
            {view === "mine" ? "My jobs" : "All recent jobs"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {view === "mine"
              ? "Jobs where your wallet is the client, provider, or evaluator."
              : "Every JobCreated event from the last ~10,000 blocks, with live status."}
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

      <ViewToggle view={view} onChange={setView} />

      <div className="mt-5">
        {isLoading ? (
          <SkeletonGrid />
        ) : isError ? (
          <ErrorState message={error?.message} onRetry={() => refetch()} />
        ) : showWalletPrompt ? (
          <ConnectWalletState />
        ) : !visibleJobs || visibleJobs.length === 0 ? (
          <EmptyState view={view} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleJobs.map((job) => (
              <JobCard key={job.id.toString()} job={job} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ViewToggle({
  view,
  onChange,
}: {
  view: View;
  onChange: (view: View) => void;
}) {
  const options: { value: View; label: string }[] = [
    { value: "mine", label: "My jobs" },
    { value: "all", label: "All recent" },
  ];

  return (
    <div
      role="tablist"
      aria-label="Job list view"
      className="mt-4 inline-flex rounded-lg border border-border bg-surface/40 p-1"
    >
      {options.map((option) => {
        const isActive = view === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-surface-2 text-text"
                : "text-muted hover:text-text"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-44 animate-pulse rounded-xl border border-border bg-surface/50"
        />
      ))}
    </div>
  );
}

function ConnectWalletState() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface/40 p-10 text-center">
      <p className="text-sm font-medium text-text">Connect your wallet</p>
      <p className="mt-1 text-sm text-muted">
        Connect a wallet to see the jobs where you’re the client, provider, or
        evaluator. Or switch to “All recent” to browse the full board.
      </p>
    </div>
  );
}

function EmptyState({ view }: { view: View }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface/40 p-10 text-center">
      <p className="text-sm text-muted">
        {view === "mine"
          ? "No jobs involve your wallet in the recent block window. Create one above, or switch to “All recent”."
          : "No jobs created in the recent block window. Create the first one above."}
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
        Failed to load jobs{message ? `: ${message.split("\n")[0]}` : "."}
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
