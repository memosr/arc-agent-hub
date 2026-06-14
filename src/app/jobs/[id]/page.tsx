"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { NetworkBanner } from "@/components/wallet/NetworkGuard";
import { JobDetail } from "@/components/jobs/JobDetail";

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const raw = params?.id;

  let jobId: bigint | undefined;
  try {
    jobId = raw !== undefined ? BigInt(raw) : undefined;
  } catch {
    jobId = undefined;
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12">
      <header className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow">ERC-8183 · AgenticCommerce</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text">
            Job {jobId !== undefined ? `#${jobId}` : ""}
          </h1>
          <Link
            href="/jobs"
            className="mt-2 inline-block text-sm text-accent-bright hover:underline"
          >
            ← All jobs
          </Link>
        </div>
        <div className="shrink-0">
          <ConnectButton />
        </div>
      </header>

      <div className="mt-6">
        <NetworkBanner />
      </div>

      <main className="mt-8">
        {jobId === undefined ? (
          <p className="text-sm text-danger">Invalid job id.</p>
        ) : (
          <JobDetail jobId={jobId} />
        )}
      </main>
    </div>
  );
}
