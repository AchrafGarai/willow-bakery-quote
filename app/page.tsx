"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defineStepper } from "@stepperize/react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, BadgeCheck, CreditCard, FileCheck, ListChecks, LoaderCircle, ReceiptText, ShieldCheck, Store, Users, type LucideIcon } from "lucide-react";

/* One small white icon per step, sitting in the header glow. */
const STEP_ICONS: Record<string, LucideIcon> = {
  activity: Store, business: Store, premises: Users, cover: ShieldCheck, check: ListChecks,
  quote: ReceiptText, accept: FileCheck, pay: CreditCard, done: BadgeCheck,
};
import { Accented, BusyPanel, Halftone, Notice, Rows, StepList } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AcceptView, DoneView, PayView, QuoteView } from "@/components/purchase";
import { Question } from "@/components/question";
import { display, gbp, questions, quotingQuestions, quotingSteps, testCard, willowAnswers, type QuestionDef, type Values } from "@/lib/data";
import { rateQuote, takePayment, type Quote, type Receipt } from "@/lib/demo-api";

const { useStepper } = defineStepper([
  { id: "activity", title: "Business", heading: "What does your business *do*?", description: "Start with your trade. We'll ask for the details next." },
  { id: "business", title: "Details", heading: "Your business *details*", description: "We'll reuse these on your quote and policy." },
  { id: "premises", title: "Premises and staff", heading: "Your premises and *team*", description: "This helps us price your cover accurately." },
  { id: "cover", title: "Cover", heading: "Choose your *cover*", description: "Pick what you need. Each one is explained in plain English." },
  { id: "check", title: "Check answers", heading: "Check your *answers*", description: "Make sure everything is right before we work out your price." },
  { id: "quote", title: "Quote", heading: "Your *quote*", description: "Your price and exactly what it covers." },
  { id: "accept", title: "Review", heading: "Review and *accept*", description: "Here's what you're agreeing to before you pay." },
  { id: "pay", title: "Payment", heading: "Pay your *first month*", description: "" },
  { id: "done", title: "Done", heading: "You're *covered*", description: "" },
]);

type StepId = "activity" | "business" | "premises" | "cover" | "check" | "quote" | "accept" | "pay" | "done";
type Task = "generate" | "recalc" | "pay";

const STORAGE = "willow-quote-draft-v1";
const quoteSteps: StepId[] = [...quotingSteps, "check"];
const buySteps: StepId[] = ["quote", "accept", "pay"];
const all = Object.values(questions).flat();
const defaults = Object.fromEntries(all.map((q) => [q.name, q.default]));
const schemaOf = (qs: QuestionDef[]) => z.object(Object.fromEntries(qs.map((q) => [q.name, q.schema])));
const shown = (qs: QuestionDef[] = [], v: Values) => qs.filter((q) => !q.showIf || q.showIf(v));
const keyOf = (v: Values) => JSON.stringify(quotingQuestions.map((q) => v[q.name]));
const stepTitle: Record<string, string> = { activity: "Your business", business: "Business details", premises: "Premises and staff", cover: "Cover" };

export default function Home() {
  const stepper = useStepper();
  const form = useForm<Values>({ mode: "onTouched", resolver: zodResolver(schemaOf(all)), defaultValues: defaults });
  const values = form.watch();

  const [quote, setQuote] = useState<Quote | null>(null);
  const [previous, setPrevious] = useState<Quote | null>(null);
  const [acceptedId, setAcceptedId] = useState<string | null>(null);
  const [acceptError, setAcceptError] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState<Task | null>(null);
  const [error, setError] = useState<{ task: Task; message: string } | null>(null);
  const [fail, setFail] = useState<Record<Task, boolean>>({ generate: false, recalc: false, pay: false });
  const [returnToCheck, setReturnToCheck] = useState(false);
  const [resumedAt, setResumedAt] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const lock = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const id = stepper.current.id as StepId;
  const stale = !!quote && quote.key !== keyOf(values);
  const accepted = !!quote && !stale && acceptedId === quote.id;

  // Leave and resume: restore the draft saved in this browser.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "null");
      if (saved) {
        form.reset({ ...defaults, ...saved.values });
        setQuote(saved.quote);
        setPrevious(saved.previous);
        setAcceptedId(saved.acceptedId);
        setReceipt(saved.receipt);
        stepper.restore(saved.snapshot);
        if (!["activity", "done"].includes(saved.snapshot?.step)) setResumedAt(saved.snapshot.step);
      }
    } catch {}
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save on every change. Card details are never stored.
  useEffect(() => {
    if (!ready) return;
    const { cardName, cardNumber, expiry, cvc, ...safe } = values;
    void cardName; void cardNumber; void expiry; void cvc;
    localStorage.setItem(STORAGE, JSON.stringify({ values: safe, snapshot: stepper.snapshot(), quote, previous, acceptedId, receipt }));
  });

  // Move focus to the new heading so screen reader and keyboard users keep their place.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [id]);

  const go = (to: StepId) => { setError(null); void stepper.goTo(to); };

  async function run(task: Task, work: (failNow: boolean) => Promise<void>, message: (e: Error) => string) {
    if (lock.current) return; // one request at a time: no duplicate quotes or charges
    lock.current = true;
    setBusy(task);
    setError(null);
    const failNow = fail[task];
    if (failNow) setFail((f) => ({ ...f, [task]: false }));
    try {
      await work(failNow);
    } catch (e) {
      setError({ task, message: message(e as Error) });
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  const unrated = (n: number) =>
    `We can't price ${n} employees online in this demo: the rating service only has prices for 2 or 4 employees.`;

  async function advance() {
    const names = shown(questions[id], values).map((q) => q.name);
    if (!(await form.trigger(names))) {
      const first = names.find((n) => form.getFieldState(n).invalid);
      if (first) form.setFocus(first);
      return;
    }
    if (returnToCheck) { setReturnToCheck(false); go("check"); } else void stepper.next();
  }

  const generate = () =>
    run(
      "generate",
      async (failNow) => {
        const v = form.getValues();
        const q = await rateQuote(v.employees as number, keyOf(v), failNow);
        setPrevious(null);
        setQuote(q);
        await stepper.goTo("quote");
      },
      (e) => (e.message === "unrated" ? unrated(values.employees as number) : "Our pricing service didn't respond. Your answers are saved, so you can try again."),
    );

  const recalc = (employees: number) =>
    run(
      "recalc",
      async (failNow) => {
        form.setValue("employees", employees);
        const q = await rateQuote(employees, keyOf(form.getValues()), failNow);
        setPrevious(quote);
        setQuote(q);
      },
      (e) =>
        e.message === "unrated"
          ? `${unrated(employees)} Your answer is saved; change it to continue.`
          : `Your corrected answer (${employees} employees) is saved. The ${gbp(quote!.monthly)} price is out of date, so you can't continue until we've updated it.`,
    );

  async function pay() {
    if (receipt) return go("done");
    const names = questions.pay.map((q) => q.name);
    if (!(await form.trigger(names))) {
      const first = names.find((n) => form.getFieldState(n).invalid);
      if (first) form.setFocus(first);
      return;
    }
    await run(
      "pay",
      async (failNow) => {
        const r = await takePayment(quote!.monthly, values.cardNumber as string, failNow);
        setReceipt(r);
        await stepper.goTo("done");
      },
      () => "Your card was declined and nothing was charged. Your accepted quote and details are kept. Check the card details or use the test card, then try again.",
    );
  }

  function resetDemo() {
    localStorage.removeItem(STORAGE);
    form.reset(defaults);
    setQuote(null); setPrevious(null); setAcceptedId(null); setReceipt(null);
    setError(null); setReturnToCheck(false); setResumedAt(null); setAcceptError(false);
    stepper.reset();
  }

  if (!ready) return null;

  const titleOf = (s: StepId) => stepper.steps.find((x) => x.id === s)!.title;
  const groups = [
    { name: "Get a quote", steps: quoteSteps.map((s) => ({ id: s, title: titleOf(s) })) },
    { name: "Buy cover", steps: buySteps.map((s) => ({ id: s, title: titleOf(s) })) },
  ];
  const control = form.control as unknown as Control;
  const firstName = ((values.contactName as string) || "").split(" ")[0];
  const needsQuote = buySteps.includes(id) || id === "done";

  let primary: { label: string; onClick: () => void; disabled?: boolean } | null = null;
  if (quotingSteps.includes(id as (typeof quotingSteps)[number])) {
    primary = { label: returnToCheck ? "Save and return to summary" : "Continue", onClick: advance };
  } else if (id === "check") {
    primary = quote && !stale
      ? { label: "View your quote", onClick: () => go("quote") }
      : { label: busy === "generate" ? "Generating your quote" : "Get my quote", onClick: generate };
  } else if (id === "quote") {
    primary = { label: "Continue", onClick: () => go("accept"), disabled: stale || !!busy };
  } else if (id === "accept") {
    primary = { label: "Continue to payment", onClick: () => (accepted ? go("pay") : setAcceptError(true)) };
  } else if (id === "pay") {
    primary = { label: busy === "pay" ? "Processing payment" : `Pay ${gbp(quote?.monthly ?? 0)}`, onClick: pay };
  }

  const title = id === "done" && firstName ? `You're *covered*, ${firstName}` : stepper.current.heading;

  return (
    <>
      <div className="mist" aria-hidden="true" />

      <header className="nav-bar rule-bottom">
        <div className="rails flex min-h-16 items-center justify-between px-(--gutter)">
          <span className="text-brand text-xl font-semibold tracking-tight">Corgi</span>
          <span className="eyebrow">{(values.businessName as string) || "Business insurance"}</span>
        </div>
      </header>

      <div className="rails flow pt-12 pb-10 sm:pt-20">
        <StepList groups={groups} current={id} />
        <div className="rail-divider">
        <main key={id} className="rule-top rule-bottom">
          <div className="panel relative">
            <div className="panel-head pr-28" data-step={id}>
              <h1 ref={heading} tabIndex={-1} className="panel-title rise outline-none" style={{ "--i": 1 } as CSSProperties}>
                <Accented text={title} />
              </h1>
              {stepper.current.description && <p className="lede rise mt-2" style={{ "--i": 2 } as CSSProperties}>{stepper.current.description}</p>}
              {(() => { const Icon = STEP_ICONS[id]; return Icon ? <Icon className="head-icon" aria-hidden /> : null; })()}
            </div>

            <div className="panel-sheet rise space-y-8" style={{ "--i": 3 } as CSSProperties}>
              {resumedAt === id && (
                <Notice title="Welcome back">We saved your answers in this browser, so you can carry on where you left off.</Notice>
              )}

              {quotingSteps.includes(id as (typeof quotingSteps)[number]) && (
                <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
                  {shown(questions[id], values).map((q) => <Question key={q.name} q={q} control={control} />)}
                </div>
              )}

              {id === "check" &&
                (busy === "generate" ? (
                  <BusyPanel title="Generating your quote" stages={["Checking your answers", "Rating your cover", "Preparing your quote"]} />
                ) : (
                  <>
                    {error?.task === "generate" && (
                      <Notice tone="error" title="We couldn't generate your quote" action={<Button variant="secondary" size="sm" onClick={generate}>Try again</Button>}>
                        {error.message}
                      </Notice>
                    )}
                    {stale && <Notice>Your answers have changed since your last quote, so we&apos;ll work out a new price.</Notice>}
                    {quotingSteps.map((s) => (
                      <section key={s}>
                        <div className="flex items-baseline justify-between">
                          <h2 className="text-ink font-medium">{stepTitle[s]}</h2>
                          <button className="link-brand text-label" onClick={() => { setReturnToCheck(true); go(s); }}>
                            Change<span className="sr-only"> {stepTitle[s].toLowerCase()}</span>
                          </button>
                        </div>
                        <Rows rows={shown(questions[s], values).map((q) => ({ label: q.label, value: display(q, values[q.name]) }))} />
                      </section>
                    ))}
                  </>
                ))}

              {needsQuote && !quote && (
                <Notice title="We don't have a quote yet" action={<Button variant="secondary" size="sm" onClick={() => go("check")}>Go to your answers</Button>} />
              )}

              {id === "quote" && quote && (
                <QuoteView
                  quote={quote}
                  previous={previous}
                  stale={stale}
                  values={values}
                  busy={busy === "recalc"}
                  error={error?.task === "recalc" ? error.message : null}
                  onUpdate={recalc}
                  onRetry={() => recalc(values.employees as number)}
                  onEditAnswers={() => go("check")}
                />
              )}

              {id === "accept" && quote && (
                <>
                  <AcceptView
                    quote={quote}
                    values={values}
                    accepted={accepted}
                    wasAccepted={!!acceptedId}
                    onAccept={(on) => { setAcceptedId(on ? quote.id : null); setAcceptError(false); }}
                  />
                  {acceptError && !accepted && (
                    <p role="alert" className="error-text -mt-5">Tick the box to accept your quote before you pay.</p>
                  )}
                </>
              )}

              {id === "pay" && quote && (
                <PayView
                  quote={quote}
                  busy={busy === "pay"}
                  error={error?.task === "pay" ? error.message : null}
                  onUseTestCard={() => Object.entries(testCard).forEach(([k, v]) => form.setValue(k, v, { shouldValidate: true }))}
                >
                  {questions.pay.map((q) => <Question key={q.name} q={q} control={control} disabled={busy === "pay"} />)}
                </PayView>
              )}

              {id === "done" && quote && receipt && <DoneView quote={quote} receipt={receipt} values={values} />}
            </div>

            <div className="panel-tray flex items-center justify-between gap-3">
              {id === "done" ? (
                <Button className="w-full" onClick={resetDemo}>Start a new quote</Button>
              ) : (
                <>
                  <Button variant="secondary" disabled={stepper.isFirst || !!busy} onClick={() => { setError(null); void stepper.prev(); }}>
                    <ArrowLeft aria-hidden="true" /> Back
                  </Button>
                  {primary && (
                    <Button onClick={primary.onClick} disabled={primary.disabled || !!busy} aria-busy={!!busy}>
                      {primary.label}
                      {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </main>

        <details className="mx-auto mt-8 max-w-md text-center">
          <summary className="link cursor-pointer list-none">Demo controls</summary>
          <div className="card mt-4 space-y-5 p-5 text-left">
            <p className="small-print">For reviewers. These sit outside the customer journey.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => form.reset({ ...form.getValues(), ...willowAnswers })}>Fill Willow Bakery answers</Button>
              <Button variant="secondary" size="sm" onClick={resetDemo}>Reset demo</Button>
            </div>
            <fieldset>
              <legend className="field-label mb-2">Make the next attempt fail</legend>
              <div className="text-label flex flex-wrap gap-x-5 gap-y-2">
                {(["generate", "recalc", "pay"] as Task[]).map((t) => (
                  <label key={t} className="flex items-center gap-2">
                    <Checkbox checked={fail[t]} onCheckedChange={(on) => setFail((f) => ({ ...f, [t]: !!on }))} />
                    {{ generate: "Quote generation", recalc: "Recalculation", pay: "Payment" }[t]}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </details>
        </div>
      </div>
    </>
  );
}
