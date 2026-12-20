"use client";

import { useState, type ReactNode } from "react";
import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { BusyPanel, Notice, PriceCard, Rows, type Row } from "@/components/bits";
import { FieldError } from "@/components/question";
import { employeesSchema, fixtures, gbp, longDate, testCard, declineCard, type Values } from "@/lib/data";
import type { Quote, Receipt } from "@/lib/demo-api";
import { cn } from "@/lib/utils";

const dates = `${longDate(fixtures.coverStart)} to ${longDate(fixtures.coverEnd)}`;

export function coverRows(v: Values): Row[] {
  const cover = (v.cover as string[]) ?? [];
  return [
    ...(cover.includes("public-liability") ? [{ label: "Public liability", value: `Up to ${gbp(fixtures.liabilityLimit)}` }] : []),
    ...(cover.includes("equipment")
      ? [
          { label: "Business equipment", value: `${gbp(v.equipmentAmount as number)} of cover` },
          { label: "Equipment claims excess", value: `${gbp(fixtures.equipmentExcess)} per claim` },
        ]
      : []),
    { label: "Not covered", value: fixtures.exclusion },
  ];
}

/* ── Quote review, with the employee count corrected in context ───────────── */

export function QuoteView(props: {
  quote: Quote;
  previous: Quote | null;
  stale: boolean;
  values: Values;
  busy: boolean;
  error: string | null;
  onUpdate: (employees: number) => void;
  onRetry: () => void;
  onEditAnswers: () => void;
}) {
  const { quote, previous, stale, values, busy, error } = props;
  const [draft, setDraft] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string>();
  const saved = values.employees as number;

  const open = () => { setDraft(String(saved)); setDraftError(undefined); };
  const cancel = () => { setDraft(null); setDraftError(undefined); };
  const apply = () => {
    const parsed = employeesSchema.safeParse(draft!.trim() === "" ? null : Number(draft));
    if (!parsed.success) return setDraftError(parsed.error.issues[0].message);
    setDraft(null);
    if (parsed.data !== saved || stale) props.onUpdate(parsed.data);
  };

  const diff = previous ? quote.monthly - previous.monthly : 0;

  return (
    <div className="space-y-8">
      {busy ? (
        <BusyPanel title="Updating your quote" stages={["Saving your corrected answer", "Re-rating your cover", "Comparing with your last price"]} />
      ) : (
        <PriceCard label={stale ? "Your last price" : "Your monthly price"} mark="£">
          <p className={cn("display mt-2 tabular-nums", stale && "text-faint")}>
            <span className={cn(stale && "line-through decoration-2")}>{gbp(quote.monthly)}</span>
            <span className="lede"> /month</span>
          </p>
          {stale ? (
            <p className="text-ink text-label mt-3 font-medium">Out of date: your answers have changed since this price.</p>
          ) : previous && diff !== 0 ? (
            <p className="eyebrow mt-3 font-normal">
              Was <span className="line-through">{gbp(previous.monthly)}</span> · {diff > 0 ? "up" : "down"} {gbp(Math.abs(diff))} a month
            </p>
          ) : (
            <p className="eyebrow mt-3 font-normal">{gbp(quote.monthly * fixtures.payments)} a year, paid monthly</p>
          )}
        </PriceCard>
      )}

      {error && (
        <Notice tone="error" title="We couldn't update your price" action={<Button variant="secondary" size="sm" onClick={props.onRetry}>Try again</Button>}>
          {error}
        </Notice>
      )}

      {!busy && !stale && previous && diff !== 0 && (
        <Notice title={`Why your price ${diff > 0 ? "went up" : "went down"} by ${gbp(Math.abs(diff))}`}>
          You told us you have {quote.employees} employees, not {previous.employees}. More staff means more people
          the business is responsible for. Your cover hasn&apos;t changed.
        </Notice>
      )}

      <Rows title="Your cover" rows={coverRows(values)} />

      <section>
        <h2 className="eyebrow mb-1">Based on your answers</h2>
        {draft === null ? (
          <Rows
            rows={[
              { label: "Business", value: values.businessName as string },
              {
                label: "Employees",
                value: saved,
                action: <button className="link-brand text-label" onClick={open} disabled={busy}>Change</button>,
              },
              { label: "Cover starts", value: longDate(values.startDate as string) },
            ]}
          />
        ) : (
          <div className="well mt-2 p-5">
            <label htmlFor="employees-edit" className="field-label">Number of employees</label>
            <Input
              id="employees-edit"
              autoFocus
              type="number"
              inputMode="numeric"
              value={draft}
              onChange={(e) => { setDraft(e.target.value); setDraftError(undefined); }}
              onKeyDown={(e) => e.key === "Enter" && apply()}
              aria-invalid={!!draftError}
              aria-describedby={draftError ? "employees-edit-error" : "employees-edit-hint"}
              className="mt-1.5 max-w-40"
            />
            <p id="employees-edit-hint" className="eyebrow mt-1.5 font-normal">
              Include part-time staff. Don&apos;t count yourself. Your other answers stay as they are.
            </p>
            <FieldError id="employees-edit-error" message={draftError} />
            <div className="mt-4 flex gap-2">
              <Button size="sm" onClick={apply}>Update quote</Button>
              <Button variant="secondary" size="sm" onClick={cancel}>Cancel</Button>
            </div>
          </div>
        )}
        <button className="link mt-3" onClick={props.onEditAnswers} disabled={busy}>Review all your answers</button>
      </section>
    </div>
  );
}

/* ── Review and accept ──────────────────────────────────────────────────── */

export function AcceptView({ quote, values, accepted, wasAccepted, onAccept }: {
  quote: Quote; values: Values; accepted: boolean; wasAccepted: boolean; onAccept: (on: boolean) => void;
}) {
  const total = quote.monthly * fixtures.payments;
  return (
    <div className="space-y-8">
      {wasAccepted && !accepted && (
        <Notice title="Please accept your updated quote">
          Your quote changed after you accepted it, so we need you to accept the new price.
        </Notice>
      )}
      <Rows title="Your cover" rows={coverRows(values)} />
      <Rows
        title="Your policy"
        rows={[
          { label: "Business", value: values.businessName as string },
          { label: "Employees", value: values.employees as number },
          { label: "Cover dates", value: dates },
        ]}
      />
      <Rows
        title="Payment schedule"
        rows={[
          { label: "Monthly payment", value: gbp(quote.monthly) },
          { label: "Number of payments", value: fixtures.payments },
          { label: "Additional fees", value: "None" },
          { label: "Total for the year", value: gbp(total) },
          { label: "Due today", value: gbp(quote.monthly), strong: true },
        ]}
      />
      <label htmlFor="accept" className="choice items-start">
        <Checkbox id="accept" checked={accepted} onCheckedChange={(on) => onAccept(!!on)} className="mt-0.5" />
        <span className="text-ink text-label">
          I accept this quote of <strong className="font-medium">{gbp(quote.monthly)} a month</strong> ({gbp(total)} for the year) and the policy terms.
        </span>
      </label>
    </div>
  );
}

/* ── Demo checkout ──────────────────────────────────────────────────────── */

export function PayView({ quote, busy, error, onUseTestCard, children }: {
  quote: Quote; busy: boolean; error: string | null; onUseTestCard: () => void; children: ReactNode;
}) {
  return (
    <div className="space-y-8">
      <Notice
        title="Demo checkout: no real money moves"
        action={<Button variant="secondary" size="sm" onClick={onUseTestCard} disabled={busy}>Use the test card</Button>}
      >
        Test card <span className="font-mono">{testCard.cardNumber}</span>, expiry {testCard.expiry}, code {testCard.cvc}.
        To see a declined payment, use <span className="font-mono">{declineCard}</span>.
      </Notice>
      {error && <Notice tone="error" title="Your payment didn't go through">{error}</Notice>}
      <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">{children}</div>
      <Rows
        rows={[
          { label: "Due today", value: gbp(quote.monthly), strong: true },
          { label: "Then", value: `${fixtures.payments - 1} monthly payments of ${gbp(quote.monthly)}` },
        ]}
      />
      {busy && <p role="status" className="sr-only">Processing your payment</p>}
    </div>
  );
}

/* ── Confirmation ───────────────────────────────────────────────────────── */

export function DoneView({ quote, receipt, values }: { quote: Quote; receipt: Receipt; values: Values }) {
  return (
    <div className="space-y-8">
      <PriceCard label="Policy reference" mark="C">
        <p className="panel-title mt-2 font-mono">{fixtures.policyRef}</p>
        <p className="tag mt-3 gap-1.5">
          <BadgeCheck className="notice-icon-success size-3.5" aria-hidden="true" /> Active demo policy
        </p>
      </PriceCard>
      <Rows
        title="Your policy"
        rows={[
          { label: "Business", value: values.businessName as string },
          { label: "Cover dates", value: dates },
          { label: "Employees", value: values.employees as number },
          { label: "Agreed price", value: `${gbp(quote.monthly)} a month (${gbp(quote.monthly * fixtures.payments)} a year)` },
          ...coverRows(values),
        ]}
      />
      <Rows
        title="Payment receipt"
        rows={[
          { label: "Receipt number", value: receipt.id },
          { label: "Amount paid", value: gbp(receipt.amount, true) },
          { label: "Paid on", value: longDate(receipt.paidOn) },
          { label: "Card", value: `Test card ending ${receipt.last4}` },
          { label: "Still to pay", value: `${fixtures.payments - 1} monthly payments of ${gbp(quote.monthly)}` },
        ]}
      />
      <p className="text-label text-subtle">We&apos;ve sent your policy documents and receipt to {values.email as string}.</p>
    </div>
  );
}

