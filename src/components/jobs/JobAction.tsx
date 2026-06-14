"use client";

import { useState, type ReactNode } from "react";
import { formatUnits, zeroAddress } from "viem";
import { useJobAction, type UseJobActionResult } from "@/hooks/useJobAction";
import { useIsArcNetwork } from "@/components/wallet/NetworkGuard";
import { txUrl } from "@/lib/arcscan";
import { JobStatus, USDC_DECIMALS, type Job } from "@/lib/jobs";

/**
 * Role-aware single action for a job. Compares the connected address against
 * job.client / job.provider / job.evaluator and renders the one move that
 * address can make at the current status. Terminal statuses render read-only.
 *
 * To add reject/claimRefund later: extend the relevant `case` with a branch
 * (e.g. evaluator reject on Funded/Submitted, anyone claimRefund after expiry)
 * and call the matching callback from useJobAction.
 */
export function JobAction({
  job,
  onConfirmed,
}: {
  job: Job;
  onConfirmed: () => void;
}) {
  const action = useJobAction(job, onConfirmed);
  const { isConnected, isArcNetwork } = useIsArcNetwork();

  if (!isConnected) {
    return (
      <Panel>
        <Muted>Connect a wallet to act on this job.</Muted>
      </Panel>
    );
  }
  if (!isArcNetwork) {
    return (
      <Panel>
        <p className="text-sm text-warning">
          Switch to Arc Testnet to act on this job.
        </p>
      </Panel>
    );
  }

  const me = action.connected?.toLowerCase();
  const isClient = !!me && me === job.client.toLowerCase();
  const isProvider = !!me && me === job.provider.toLowerCase();
  const isEvaluator = !!me && me === job.evaluator.toLowerCase();
  const budgetText = `${formatUnits(job.budget, USDC_DECIMALS)} USDC`;

  let body: ReactNode;
  switch (job.status) {
    case JobStatus.Open:
      if (job.provider.toLowerCase() === zeroAddress) {
        body = <Muted>No provider is set for this job.</Muted>;
      } else if (job.budget === 0n) {
        body = isProvider ? (
          <SetBudgetForm action={action} />
        ) : (
          <Muted>Waiting for the provider to set a budget.</Muted>
        );
      } else {
        body = isClient ? (
          <FundPanel action={action} budgetText={budgetText} />
        ) : (
          <Muted>
            Budget set ({budgetText}). Waiting for the client to approve &amp;
            fund.
          </Muted>
        );
      }
      break;
    case JobStatus.Funded:
      body = isProvider ? (
        <SubmitForm action={action} />
      ) : (
        <Muted>
          Funded ({budgetText}). Waiting for the provider to submit the
          deliverable.
        </Muted>
      );
      break;
    case JobStatus.Submitted:
      body = isEvaluator ? (
        <CompleteForm action={action} budgetText={budgetText} />
      ) : (
        <Muted>
          Submitted. Waiting for the evaluator to complete and release{" "}
          {budgetText}.
        </Muted>
      );
      break;
    default:
      body = <Muted>This job is settled — no further action.</Muted>;
  }

  return (
    <Panel>
      {body}
      <ActionStatus action={action} />
    </Panel>
  );
}

function SetBudgetForm({ action }: { action: UseJobActionResult }) {
  const [amount, setAmount] = useState("");
  const num = Number(amount);
  const valid = Number.isFinite(num) && num > 0;
  const busy = action.isPending || action.isConfirming;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) action.setBudget(amount.trim());
      }}
      className="space-y-3"
    >
      <Heading>You are the provider — set the budget</Heading>
      <label className="block text-sm text-muted">Budget (USDC)</label>
      <input
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="100"
        className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text placeholder:text-faint focus:border-accent"
      />
      <ActionButton disabled={!valid || busy}>
        {busy ? "Setting budget…" : "Set budget"}
      </ActionButton>
    </form>
  );
}

function FundPanel({
  action,
  budgetText,
}: {
  action: UseJobActionResult;
  budgetText: string;
}) {
  const busy = action.isPending || action.isConfirming;

  if (action.isAllowanceLoading && action.allowance === undefined) {
    return <Muted>Checking USDC allowance…</Muted>;
  }

  return (
    <div className="space-y-3">
      <Heading>You are the client — approve &amp; fund</Heading>
      <p className="text-sm text-muted">
        Escrows {budgetText} into the contract.{" "}
        {action.needsApproval
          ? "Step 1 of 2: approve USDC, then fund."
          : "Allowance ready — fund to escrow."}
      </p>
      {action.needsApproval ? (
        <ActionButton onClick={action.approve} disabled={busy}>
          {action.lastAction === "approve" && busy
            ? "Approving…"
            : `Approve ${budgetText}`}
        </ActionButton>
      ) : (
        <ActionButton onClick={action.fund} disabled={busy}>
          {busy ? "Funding…" : `Fund ${budgetText}`}
        </ActionButton>
      )}
    </div>
  );
}

function SubmitForm({ action }: { action: UseJobActionResult }) {
  const [deliverable, setDeliverable] = useState("");
  const valid = deliverable.trim().length > 0;
  const busy = action.isPending || action.isConfirming;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) action.submit(deliverable.trim());
      }}
      className="space-y-3"
    >
      <Heading>You are the provider — submit the deliverable</Heading>
      <label className="block text-sm text-muted">Deliverable reference</label>
      <input
        value={deliverable}
        onChange={(e) => setDeliverable(e.target.value)}
        spellCheck={false}
        placeholder="ipfs://… or any text (hashed to bytes32)"
        className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text placeholder:text-faint focus:border-accent"
      />
      <ActionButton disabled={!valid || busy}>
        {busy ? "Submitting…" : "Submit deliverable"}
      </ActionButton>
    </form>
  );
}

function CompleteForm({
  action,
  budgetText,
}: {
  action: UseJobActionResult;
  budgetText: string;
}) {
  const [reason, setReason] = useState("approved");
  const valid = reason.trim().length > 0;
  const busy = action.isPending || action.isConfirming;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) action.complete(reason.trim());
      }}
      className="space-y-3"
    >
      <Heading>You are the evaluator — review &amp; complete</Heading>
      <p className="text-sm text-muted">
        Releases {budgetText} to the provider (platform &amp; evaluator fees are
        0% right now).
      </p>
      <label className="block text-sm text-muted">Reason (stored as bytes32)</label>
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        spellCheck={false}
        placeholder="approved"
        className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text placeholder:text-faint focus:border-accent"
      />
      <ActionButton disabled={!valid || busy}>
        {busy ? "Completing…" : "Complete & release payment"}
      </ActionButton>
    </form>
  );
}

function ActionStatus({ action }: { action: UseJobActionResult }) {
  if (action.error) {
    return (
      <p className="mt-3 break-words text-xs text-danger">
        {action.error.message.split("\n")[0]}
      </p>
    );
  }
  if (!action.hash) return null;
  return (
    <div className="mt-4 rounded-lg border border-border bg-surface-2 p-3 text-sm">
      {action.isConfirmed ? (
        <p className="font-medium text-success">✓ Confirmed</p>
      ) : (
        <p className="text-muted">Waiting for confirmation…</p>
      )}
      <a
        href={txUrl(action.hash)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-block break-all font-mono text-xs text-accent-bright hover:underline"
      >
        View on ArcScan ↗
      </a>
    </div>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-5">
      {children}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold text-text">{children}</p>;
}

function Muted({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function ActionButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={disabled}
      className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}
