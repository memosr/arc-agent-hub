"use client";

import Link from "next/link";
import { formatUnits, zeroAddress } from "viem";
import { shorten } from "@/lib/arcscan";
import { statusMeta, USDC_DECIMALS, type Job } from "@/lib/jobs";

/** One job in the list. The whole card links to the detail route. */
export function JobCard({ job }: { job: Job }) {
  const meta = statusMeta(job.status);
  const budget = formatUnits(job.budget, USDC_DECIMALS);

  return (
    <Link
      href={`/jobs/${job.id}`}
      className="group flex flex-col rounded-xl border border-border bg-surface/70 p-4 transition-colors hover:border-border-strong"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm text-muted">#{job.id.toString()}</span>
        <span
          className={`rounded-md px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
        >
          {meta.label}
        </span>
      </div>

      {job.description ? (
        <p className="mt-2 line-clamp-2 text-sm text-text" title={job.description}>
          {job.description}
        </p>
      ) : (
        <p className="mt-2 text-sm text-faint">No description</p>
      )}

      <div className="mt-3 font-mono text-lg font-semibold text-text">
        {budget}
        <span className="ml-1 text-xs font-normal text-muted">USDC</span>
      </div>

      <dl className="mt-3 space-y-1 border-t border-border pt-3 text-xs">
        <AddrRow label="Client" addr={job.client} />
        <AddrRow label="Provider" addr={job.provider} />
        <AddrRow label="Evaluator" addr={job.evaluator} />
      </dl>
    </Link>
  );
}

function AddrRow({ label, addr }: { label: string; addr: `0x${string}` }) {
  const isZero = addr.toLowerCase() === zeroAddress;
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-faint">{label}</dt>
      <dd className="font-mono text-muted" title={addr}>
        {isZero ? "—" : shorten(addr)}
      </dd>
    </div>
  );
}
