"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defineStepper } from "@stepperize/react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { BusyPanel, Notice, Orb, Rows } from "@/components/bits";
import { AcceptView, DoneView, PayView, QuoteView } from "@/components/purchase";
import { Question } from "@/components/question";
import { display, gbp, questions, quotingQuestions, quotingSteps, testCard, willowAnswers, type QuestionDef, type Values } from "@/lib/data";
import { rateQuote, takePayment, type Quote, type Receipt } from "@/lib/demo-api";
import { cn } from "@/lib/utils";

const { useStepper } = defineStepper([
  { id: "activity", title: "Business", heading: "What does your business do?", description: "Start with your trade. We'll ask for the details next." },
  { id: "business", title: "Details", heading: "Your business details", description: "We'll reuse these on your quote and policy." },
  { id: "premises", title: "Premises and staff", heading: "Your premises and team", description: "This helps us price your cover accurately." },
  { id: "cover", title: "Cover", heading: "Choose your cover", description: "Pick what you need. Each one is explained in plain English." },
  { id: "check", title: "Check answers", heading: "Check your answers", description: "Make sure everything is right before we work out your price." },
  { id: "quote", title: "Quote", heading: "Your quote", description: "Your price and exactly what it covers." },
  { id: "accept", title: "Review", heading: "Review and accept", description: "Here's what you're agreeing to before you pay." },
  { id: "pay", title: "Payment", heading: "Pay your first month", description: "" },
  { id: "done", title: "Done", heading: "You're covered", description: "" },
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

  const phase = quoteSteps.includes(id) ? quoteSteps : buySteps.includes(id) ? buySteps : null;
  const phaseName = phase === quoteSteps ? "Get a quote" : "Buy cover";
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

  return (
    <>
      <header className="container-narrow flex min-h-[60px] items-center justify-between py-2">
        <span className="text-brand-text text-lg font-bold tracking-tight">Corgi</span>
        <span className="text-secondary-text text-sm">{(values.businessName as string) || "Business insurance"}</span>
      </header>

      <main key={id} className="container-narrow pt-10 pb-16 sm:pt-14">
        {phase && (
          <div className="rise" style={{ "--i": 0 } as CSSProperties}>
            <p className="label">
              {phaseName} · Step {phase.indexOf(id) + 1} of {phase.length} · {stepper.current.title}
            </p>
            <div className="mt-3 flex gap-1" aria-hidden="true">
              {phase.map((s, i) => (
                <span key={s} className={cn("h-1 flex-1 rounded-full", i <= phase.indexOf(id) ? "bg-contrast" : "bg-bg-300")} />
              ))}
            </div>
          </div>
        )}

        {id === "done" && <div className="rise" style={{ "--i": 0 } as CSSProperties}><Orb size={56} /></div>}

        <h1 ref={heading} tabIndex={-1} className="rise mt-8 text-[1.75rem] leading-tight tracking-[-0.02em] outline-none sm:text-[2rem]" style={{ "--i": 1 } as CSSProperties}>
          {id === "done" && firstName ? `You're covered, ${firstName}` : stepper.current.heading}
        </h1>
        {stepper.current.description && (
          <p className="rise mt-2 text-pretty" style={{ "--i": 2 } as CSSProperties}>{stepper.current.description}</p>
        )}

        <div className="rise mt-10 space-y-8" style={{ "--i": 3 } as CSSProperties}>
          {resumedAt === id && (
            <Notice title="Welcome back">We saved your answers in this browser, so you can carry on where you left off.</Notice>
          )}

          {quotingSteps.includes(id as (typeof quotingSteps)[number]) && (
            <div className="grid gap-x-4 gap-y-7 sm:grid-cols-2">
              {shown(questions[id], values).map((q) => <Question key={q.name} q={q} control={control} />)}
            </div>
          )}

          {id === "check" &&
            (busy === "generate" ? (
              <BusyPanel title="Generating your quote" stages={["Checking your answers", "Rating your cover", "Preparing your quote"]} />
            ) : (
              <>
                {error?.task === "generate" && (
                  <Notice tone="error" title="We couldn't generate your quote" action={<button className="btn" onClick={generate}>Try again</button>}>
                    {error.message}
                  </Notice>
                )}
                {stale && <Notice>Your answers have changed since your last quote, so we&apos;ll work out a new price.</Notice>}
                {quotingSteps.map((s) => (
                  <section key={s}>
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-contrast text-base font-semibold">{stepTitle[s]}</h2>
                      <button className="link text-sm" onClick={() => { setReturnToCheck(true); go(s); }}>
                        Change<span className="sr-only"> {stepTitle[s].toLowerCase()}</span>
                      </button>
                    </div>
                    <Rows rows={shown(questions[s], values).map((q) => ({ label: q.label, value: display(q, values[q.name]) }))} />
                  </section>
                ))}
              </>
            ))}

          {needsQuote && !quote && (
            <Notice title="We don't have a quote yet" action={<button className="btn" onClick={() => go("check")}>Go to your answers</button>} />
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
                <p role="alert" className="-mt-5 text-sm font-medium text-red-700">Tick the box to accept your quote before you pay.</p>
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

        <div className="border-line mt-12 flex items-center justify-between gap-3 border-t pt-6">
          {id === "done" ? (
            <button className="btn" onClick={resetDemo}>Start a new quote</button>
          ) : (
            <>
              <button className="btn" disabled={stepper.isFirst || !!busy} onClick={() => { setError(null); void stepper.prev(); }}>
                <ArrowLeft className="size-4" aria-hidden="true" /> Back
              </button>
              {primary && (
                <button className="btn btn-solid" onClick={primary.onClick} disabled={primary.disabled || !!busy} aria-busy={!!busy}>
                  {primary.label}
                  {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="size-4" aria-hidden="true" />}
                </button>
              )}
            </>
          )}
        </div>
      </main>

      <details className="container-narrow border-line mb-10 rounded-2xl border p-4 text-sm">
        <summary className="text-contrast cursor-pointer font-medium">Demo controls</summary>
        <div className="mt-4 space-y-5">
          <p className="text-secondary-text">For reviewers. These sit outside the customer journey.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => form.reset({ ...form.getValues(), ...willowAnswers })}>Fill Willow Bakery answers</button>
            <button className="btn" onClick={resetDemo}>Reset demo</button>
          </div>
          <fieldset>
            <legend className="label mb-2">Make the next attempt fail</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {(["generate", "recalc", "pay"] as Task[]).map((t) => (
                <label key={t} className="flex items-center gap-2">
                  <input type="checkbox" className="accent-[var(--accent)]" checked={fail[t]} onChange={(e) => setFail((f) => ({ ...f, [t]: e.target.checked }))} />
                  {{ generate: "Quote generation", recalc: "Recalculation", pay: "Payment" }[t]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </details>
    </>
  );
}
