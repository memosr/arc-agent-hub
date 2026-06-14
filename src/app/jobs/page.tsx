import Link from "next/link";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { NetworkBanner } from "@/components/wallet/NetworkGuard";
import { CreateJobForm } from "@/components/jobs/CreateJobForm";
import { JobList } from "@/components/jobs/JobList";
import { AGENTIC_COMMERCE_ADDRESS } from "@/lib/jobs";
import { addressUrl, shorten } from "@/lib/arcscan";

export default function JobsPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <header className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow">Arc Testnet · ERC-8183 · AgenticCommerce</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Job Board
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Create and settle on-chain jobs between a client, provider, and
            evaluator — budgets escrowed in USDC.{" "}
            <Link href="/" className="text-accent-bright hover:underline">
              ← Agents
            </Link>
          </p>
        </div>
        <div className="shrink-0">
          <ConnectButton />
        </div>
      </header>

      <div className="mt-6">
        <NetworkBanner />
      </div>

      <main className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[380px_1fr]">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <CreateJobForm />
          <ContractFootnote />
        </div>
        <JobList />
      </main>
    </div>
  );
}

function ContractFootnote() {
  return (
    <dl className="mt-4 space-y-2 rounded-xl border border-border bg-surface/40 p-4 text-xs">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-faint">AgenticCommerce</dt>
        <dd>
          <a
            href={addressUrl(AGENTIC_COMMERCE_ADDRESS)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-muted hover:text-accent-bright"
            title={AGENTIC_COMMERCE_ADDRESS}
          >
            {shorten(AGENTIC_COMMERCE_ADDRESS)}
          </a>
        </dd>
      </div>
      <p className="text-faint">
        ERC-1967 proxy, verified on ArcScan. Budgets use USDC (6 decimals).
      </p>
    </dl>
  );
}
