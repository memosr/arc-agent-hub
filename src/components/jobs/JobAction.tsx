"use client";

import { useState, type ReactNode } from "react";
import { formatUnits, zeroAddress } from "viem";
import { useJobAction, type UseJobActionResult } from "@/hooks/useJobAction";
import { useIsArcNetwork } from "@/components/wallet/NetworkGuard";
import { txUrl } from "@/lib/arcscan";
import { JobStatus, USDC_DECIMALS, type Job } from "@/lib/jobs";

/**
 * Role-aware actions for a job. Compares the connected address against
 * job.client / job.provider / job.evaluator and renders the move(s) that
 * address can make at the current status. Terminal statuses render read-only.
 *
 * Reject/refund branches:
 *  - Open + client            → cancel (reject) the job they opened
 *  - Funded + evaluator       → reject, refunding escrow to the client
 *  - Submitted + evaluator    → two choices: complete (approve) OR reject
 *  - Funded/Submitted + client, past expiry → claim the escrowed refund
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
  const nowSec = Math.floor(Date.now() / 1000);
  const isPastExpiry = nowSec > Number(job.expiredAt);

  let body: ReactNode;
  switch (job.status) {
    case JobStatus.Open: {
      let primary: ReactNode;
      if (job.provider.toLowerCase() === zeroAddress) {
        primary = <Muted>No provider is set for this job.</Muted>;
      } else if (job.budget === 0n) {
        primary = isProvider ? (
          <SetBudgetForm action={action} />
        ) : (
          <Muted>Waiting for the provider to set a budget.</Muted>
        );
      } else {
        primary = isClient ? (
          <FundPanel action={action} budgetText={budgetText} />
        ) : (
          <Muted>
            Budget set ({budgetText}). Waiting for the client to approve &amp;
            fund.
          </Muted>
        );
      }
      // The client can cancel an unfunded job they opened.
      body = (
        <div className="space-y-5">
          {primary}
          {isClient && <CancelJob action={action} />}
        </div>
      );
      break;
    }
    case JobStatus.Funded:
      if (isProvider) {
        body = <SubmitForm action={action} />;
      } else if (isEvaluator) {
        body = <RejectPanel action={action} budgetText={budgetText} />;
      } else if (isClient && isPastExpiry) {
        body = <ClaimRefund action={action} budgetText={budgetText} />;
      } else {
        body = (
          <Muted>
            Funded ({budgetText}). Waiting for the provider to submit the
            deliverable.
          </Muted>
        );
      }
      break;
    case JobStatus.Submitted:
      if (isEvaluator) {
        body = <EvaluatorDecision action={action} budgetText={budgetText} />;
      } else if (isClient && isPastExpiry) {
        body = <ClaimRefund action={action} budgetText={budgetText} />;
      } else {
        body = (
          <Muted>
            Submitted. Waiting for the evaluator to complete and release{" "}
            {budgetText}.
          </Muted>
        );
      }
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
  const completing = busy && action.lastAction === "complete";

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
        {completing ? "Completing…" : "Complete & release payment"}
      </ActionButton>
    </form>
  );
}

/**
 * Reject form with a bytes32 reason (hashed the same way Complete hashes its
 * reason). Reused for client-cancel (Open) and evaluator-reject (Funded/Submitted).
 */
function RejectForm({
  action,
  heading,
  description,
  buttonLabel,
  defaultReason,
}: {
  action: UseJobActionResult;
  heading: string;
  description: string;
  buttonLabel: string;
  defaultReason: string;
}) {
  const [reason, setReason] = useState(defaultReason);
  const valid = reason.trim().length > 0;
  const busy = action.isPending || action.isConfirming;
  const rejecting = busy && action.lastAction === "reject";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) action.reject(reason.trim());
      }}
      className="space-y-3"
    >
      <Heading>{heading}</Heading>
      <p className="text-sm text-muted">{description}</p>
      <label className="block text-sm text-muted">Reason (stored as bytes32)</label>
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        spellCheck={false}
        placeholder="rejected"
        className="w-full rounded-lg border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text placeholder:text-faint focus:border-accent"
      />
      <ActionButton disabled={!valid || busy} variant="danger">
        {rejecting ? "Rejecting…" : buttonLabel}
      </ActionButton>
    </form>
  );
}

/** Open + client: cancel the job they opened (no escrow at risk yet). */
function CancelJob({ action }: { action: UseJobActionResult }) {
  return (
    <div className="border-t border-border pt-5">
      <RejectForm
        action={action}
        heading="You are the client — cancel this job"
        description="Rejects the job you opened (status → Rejected). No funds are escrowed yet."
        buttonLabel="Cancel job"
        defaultReason="cancelled"
      />
    </div>
  );
}

/** Funded + evaluator: reject and return the escrow to the client. */
function RejectPanel({
  action,
  budgetText,
}: {
  action: UseJobActionResult;
  budgetText: string;
}) {
  return (
    <RejectForm
      action={action}
      heading="You are the evaluator — reject this job"
      description={`Refunds ${budgetText} to the client (status → Rejected).`}
      buttonLabel="Reject & refund client"
      defaultReason="rejected"
    />
  );
}

/** Submitted + evaluator: approve (complete) OR reject and refund. */
function EvaluatorDecision({
  action,
  budgetText,
}: {
  action: UseJobActionResult;
  budgetText: string;
}) {
  return (
    <div className="space-y-5">
      <CompleteForm action={action} budgetText={budgetText} />
      <div className="border-t border-border pt-5">
        <RejectForm
          action={action}
          heading="…or reject and refund the client"
          description={`Returns ${budgetText} to the client (status → Rejected).`}
          buttonLabel="Reject & refund client"
          defaultReason="rejected"
        />
      </div>
    </div>
  );
}

/** Funded/Submitted + client, past expiry: reclaim the escrowed funds. */
function ClaimRefund({
  action,
  budgetText,
}: {
  action: UseJobActionResult;
  budgetText: string;
}) {
  const busy = action.isPending || action.isConfirming;
  const claiming = busy && action.lastAction === "claimRefund";

  return (
    <div className="space-y-3">
      <Heading>You are the client — claim your refund</Heading>
      <p className="text-sm text-muted">
        The deadline passed with {budgetText} still in escrow. Reclaim it to
        your wallet.
      </p>
      <ActionButton onClick={action.claimRefund} disabled={busy}>
        {claiming ? "Claiming…" : `Claim refund (${budgetText})`}
      </ActionButton>
    </div>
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
  variant = "accent",
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  variant?: "accent" | "danger";
}) {
  const color =
    variant === "danger"
      ? "bg-danger hover:bg-danger/90"
      : "bg-accent hover:bg-accent-bright";
  return (
    <button
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={disabled}
      className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${color}`}
    >
      {children}
    </button>
  );
}
