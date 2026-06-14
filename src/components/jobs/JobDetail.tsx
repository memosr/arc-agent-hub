"use client";

import { formatUnits, zeroAddress } from "viem";
import { addressUrl, shorten } from "@/lib/arcscan";
import { useJob } from "@/hooks/useJob";
import { JobStatus, statusMeta, USDC_DECIMALS } from "@/lib/jobs";
import { JobAction } from "./JobAction";

export function JobDetail({ jobId }: { jobId: bigint }) {
  const { job, notFound, isLoading, isError, error, refetch, isFetching } =
    useJob(jobId);

  if (isLoading) {
    return (
      <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface/50" />
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-danger/40 bg-danger/10 p-6">
        <p className="text-sm text-danger">
          Failed to load job
          {error?.message ? `: ${error.message.split("\n")[0]}` : "."}
        </p>
        <button
          type="button"
          onClick={refetch}
          className="mt-3 rounded-lg border border-danger/50 px-4 py-2 text-sm text-danger hover:bg-danger/10"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!job || notFound) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-surface/40 p-10 text-center">
        <p className="text-sm text-muted">
          Job #{jobId.toString()} does not exist.
        </p>
      </div>
    );
  }

  const meta = statusMeta(job.status);
  const budget = formatUnits(job.budget, USDC_DECIMALS);
  const expiry = new Date(Number(job.expiredAt) * 1000);
  const isExpired = job.status === JobStatus.Expired;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-surface/70 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-sm text-muted">#{job.id.toString()}</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-text">
              {budget}
              <span className="ml-1.5 text-sm font-normal text-muted">USDC</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
            <button
              type="button"
              onClick={refetch}
              disabled={isFetching}
              className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-border-strong disabled:opacity-50"
            >
              {isFetching ? "…" : "Refresh"}
            </button>
          </div>
        </div>

        {job.description ? (
          <p className="mt-4 whitespace-pre-wrap text-sm text-text">
            {job.description}
          </p>
        ) : (
          <p className="mt-4 text-sm text-faint">No description</p>
        )}

        <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <AddrItem label="Client" addr={job.client} />
          <AddrItem label="Provider" addr={job.provider} />
          <AddrItem label="Evaluator" addr={job.evaluator} />
          <div>
            <dt className="text-xs text-faint">Expires</dt>
            <dd className={isExpired ? "text-warning" : "text-text"}>
              {expiry.toLocaleString()}
              {isExpired ? " (expired)" : ""}
            </dd>
          </div>
        </dl>
      </section>

      <JobAction job={job} onConfirmed={refetch} />
    </div>
  );
}

function AddrItem({ label, addr }: { label: string; addr: `0x${string}` }) {
  const isZero = addr.toLowerCase() === zeroAddress;
  return (
    <div>
      <dt className="text-xs text-faint">{label}</dt>
      <dd>
        {isZero ? (
          <span className="text-muted">— not set</span>
        ) : (
          <a
            href={addressUrl(addr)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-muted hover:text-accent-bright"
            title={addr}
          >
            {shorten(addr)}
          </a>
        )}
      </dd>
    </div>
  );
}
