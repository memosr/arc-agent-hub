"use client";

import { useState } from "react";
import Link from "next/link";
import { isAddress } from "viem";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateJob } from "@/hooks/useCreateJob";
import { useIsArcNetwork } from "@/components/wallet/NetworkGuard";
import { txUrl } from "@/lib/arcscan";

/** Contract requires expiredAt > now + 5 min; pad to 6 to avoid edge rejects. */
const MIN_LEAD_SECONDS = 6 * 60;

const inputClass =
  "w-full rounded-lg border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text placeholder:text-faint focus:border-accent";

export function CreateJobForm() {
  const [provider, setProvider] = useState("");
  const [evaluator, setEvaluator] = useState("");
  const [hours, setHours] = useState("24");
  const [description, setDescription] = useState("");

  const queryClient = useQueryClient();
  const { isConnected, isArcNetwork } = useIsArcNetwork();

  const {
    createJob,
    reset,
    hash,
    jobId,
    isPending,
    isConfirming,
    isConfirmed,
    error,
  } = useCreateJob(() =>
    queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  );

  const providerValid = isAddress(provider.trim());
  const evaluatorValid = isAddress(evaluator.trim());
  const hoursNum = Number(hours);
  const hoursValid = Number.isFinite(hoursNum) && hoursNum > 0;
  const descriptionValid = description.trim().length > 0;
  const busy = isPending || isConfirming;
  const canSubmit =
    isConnected &&
    isArcNetwork &&
    providerValid &&
    evaluatorValid &&
    hoursValid &&
    descriptionValid &&
    !busy;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const lead = Math.max(Math.floor(hoursNum * 3600), MIN_LEAD_SECONDS);
    const expiredAt = BigInt(Math.floor(Date.now() / 1000) + lead);
    createJob({
      provider: provider.trim() as `0x${string}`,
      evaluator: evaluator.trim() as `0x${string}`,
      expiredAt,
      description: description.trim(),
    });
  };

  return (
    <section className="rounded-2xl border border-border bg-surface/80 p-6 backdrop-blur">
      <p className="eyebrow">New job</p>
      <h2 className="mt-1 text-xl font-semibold text-text">Create a job</h2>
      <p className="mt-1 text-sm text-muted">
        Calls{" "}
        <code className="font-mono text-faint">createJob(...)</code>. You become
        the <span className="text-text">client</span>; the provider sets the
        budget next.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Field
          label="Provider address"
          value={provider}
          onChange={setProvider}
          placeholder="0x… (does the work, sets budget)"
          invalid={provider.trim().length > 0 && !providerValid}
        />
        <Field
          label="Evaluator address"
          value={evaluator}
          onChange={setEvaluator}
          placeholder="0x… (approves & completes)"
          invalid={evaluator.trim().length > 0 && !evaluatorValid}
        />

        <div>
          <label
            htmlFor="hours"
            className="block text-sm font-medium text-muted"
          >
            Expires in (hours)
          </label>
          <input
            id="hours"
            type="number"
            min="1"
            step="1"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className={`mt-1 ${inputClass}`}
          />
          <p className="mt-1 text-xs text-faint">
            Sets an absolute on-chain expiry; minimum ~5 minutes from now.
          </p>
        </div>

        <div>
          <label htmlFor="desc" className="block text-sm font-medium text-muted">
            Description
          </label>
          <textarea
            id="desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What needs to be done…"
            className={`mt-1 ${inputClass} resize-y`}
          />
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending
            ? "Confirm in wallet…"
            : isConfirming
              ? "Creating…"
              : "Create job"}
        </button>
      </form>

      {!isConnected ? (
        <p className="mt-3 text-xs text-muted">Connect a wallet to create a job.</p>
      ) : !isArcNetwork ? (
        <p className="mt-3 text-xs text-warning">
          Switch to Arc Testnet to create a job.
        </p>
      ) : null}

      {hash ? (
        <div className="mt-4 rounded-lg border border-border bg-surface-2 p-3 text-sm">
          {isConfirmed ? (
            <p className="font-medium text-success">
              ✓ Created{jobId !== undefined ? ` — job #${jobId}` : ""}
            </p>
          ) : (
            <p className="text-muted">Waiting for confirmation…</p>
          )}
          <a
            href={txUrl(hash)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block break-all font-mono text-xs text-accent-bright hover:underline"
          >
            View on ArcScan ↗
          </a>
          {isConfirmed && jobId !== undefined ? (
            <div className="mt-2 flex items-center gap-3">
              <Link
                href={`/jobs/${jobId}`}
                className="text-xs font-medium text-accent-bright hover:underline"
              >
                Open job #{jobId.toString()} →
              </Link>
              <button
                type="button"
                onClick={reset}
                className="text-xs text-faint hover:text-muted"
              >
                Create another
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 break-words text-xs text-danger">
          {error.message.split("\n")[0]}
        </p>
      ) : null}
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  invalid: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-muted">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        autoComplete="off"
        placeholder={placeholder}
        className={`mt-1 ${inputClass}`}
      />
      {invalid ? (
        <p className="mt-1 text-xs text-danger">Not a valid address.</p>
      ) : null}
    </div>
  );
}
