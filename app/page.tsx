"use client";

import { useState, type CSSProperties } from "react";
import { useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defineStepper } from "@stepperize/react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Loader } from "lucide-react";
import { Question } from "@/components/question";
import { Button } from "@/components/ui/button";
import { questions, type QuestionDef } from "@/lib/data";
import { quote, type Answers } from "@/lib/quote";
import { cn } from "@/lib/utils";

const { useStepper } = defineStepper([
  { id: "business", title: "Business", kicker: "Let's start with", heading: "your bakery.", description: "A few basics so we can size your cover." },
  { id: "operations", title: "Operations", kicker: "How you", heading: "serve people.", description: "Seating, delivery and events each shape your risk." },
  { id: "plan", title: "Plan", kicker: "Choose", heading: "your cover.", description: "Pick a plan, then add any extras." },
  { id: "quote", title: "Quote", kicker: "Your price,", heading: "explained.", description: "Every factor we applied, in the open." },
  { id: "checkout", title: "Checkout", kicker: "One last", heading: "step.", description: "This is a demo. No real payment is taken." },
  { id: "confirmation", title: "Done", kicker: "You're", heading: "covered.", description: "" },
]);

const orbs: Record<string, [string, string, string]> = {
  business: ["oklch(0.8 0.16 70)", "oklch(0.65 0.2 25)", "oklch(0.75 0.12 320)"],
  operations: ["oklch(0.78 0.15 50)", "oklch(0.62 0.22 350)", "oklch(0.72 0.14 290)"],
  plan: ["oklch(0.76 0.14 310)", "oklch(0.6 0.2 330)", "oklch(0.8 0.12 60)"],
  quote: ["oklch(0.84 0.15 75)", "oklch(0.66 0.21 20)", "oklch(0.76 0.13 305)"],
  checkout: ["oklch(0.72 0.14 265)", "oklch(0.58 0.2 290)", "oklch(0.8 0.11 330)"],
  confirmation: ["oklch(0.87 0.14 90)", "oklch(0.7 0.17 40)", "oklch(0.78 0.12 320)"],
};

const all = Object.values(questions).flat();
const schemaOf = (qs: QuestionDef[]) => z.object(Object.fromEntries(qs.map((q) => [q.name, q.schema])));
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

function Orb({ className, orbit }: { className?: string; orbit?: boolean }) {
  return (
    <div className={cn("relative isolate shrink-0", className)}>
      <div className="halo" />
      {orbit && <div className="orbit" />}
      <div className="orb size-full" />
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-1.5 text-sm backdrop-blur">
      {children}
    </span>
  );
}

export default function Home() {
  const stepper = useStepper();
  const form = useForm({
    mode: "onTouched",
    resolver: zodResolver(schemaOf(all)),
    defaultValues: Object.fromEntries(all.map((q) => [q.name, q.default])),
  });
  const [policyNumber, setPolicyNumber] = useState("");
  const values = form.watch();
  const step = stepper.current;
  const id = step.id;
  const stepQuestions = questions[id] ?? [];
  const valid = schemaOf(stepQuestions).safeParse(values).success;
  const q = values.plan ? quote(values as Answers) : null;
  const price = q && (values.annual ? `${usd(q.annual)}/yr` : `${usd(q.monthly)}/mo`);
  const showcase = id === "quote" || id === "confirmation";
  const [a, b, c] = orbs[id];

  const next = () => {
    if (id === "checkout") setPolicyNumber(`WB-${Math.floor(100000 + Math.random() * 900000)}`);
    stepper.next();
    window.scrollTo({ top: 0 });
  };
  const restart = () => {
    form.reset();
    stepper.reset();
  };

  return (
    <div className="stage relative isolate flex-1" style={{ "--orb-a": a, "--orb-b": b, "--orb-c": c } as CSSProperties}>
      <div className="ambient" />
      <div className="dots" />

      <header className="mx-auto flex max-w-xl items-center justify-between px-6 pt-6">
        <div className="flex items-center gap-2.5">
          <div className="orb size-5" />
          <span className="font-heading text-xl">Willow Bakery</span>
        </div>
        <span className="text-muted-foreground text-xs tracking-[0.18em] uppercase">Insurance</span>
      </header>

      <main key={id} className={cn("enter mx-auto max-w-xl px-6 pt-12 pb-44", showcase && "text-center")}>
        {showcase ? (
          <div className="mb-10 flex flex-col items-center gap-8">
            <Orb orbit className="mt-6 size-44 sm:size-52" />
            <Pill>
              {id === "quote" ? (
                <><Loader className="size-3.5 animate-[spin_4s_linear_infinite]" />{q?.applied.length} risk factors applied</>
              ) : (
                <><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-emerald-400" /></span>Policy active</>
              )}
            </Pill>
          </div>
        ) : (
          <Orb className="mb-10 size-12" />
        )}

        <h1 className="font-heading text-5xl leading-[0.95] tracking-tight sm:text-6xl">
          <span className="text-foreground/40 block italic">{step.kicker}</span>
          {id === "confirmation" ? `covered, ${(values.ownerName as string).split(" ")[0]}.` : step.heading}
        </h1>
        {step.description && <p className="text-muted-foreground mt-4">{step.description}</p>}

        {id === "quote" && q && (
          <div className="mt-10">
            <p className="font-heading text-7xl tracking-tight">{values.annual ? usd(q.annual) : usd(q.monthly)}</p>
            <p className="text-muted-foreground mt-1 text-sm">
              {values.annual ? `per year · about ${usd(Math.round(q.annual / 12))}/mo` : "per month"} · {q.plan.name}
            </p>
          </div>
        )}

        {id === "confirmation" && (
          <div className="mt-10 space-y-8">
            <div>
              <p className="text-muted-foreground text-xs tracking-[0.18em] uppercase">Policy number</p>
              <p className="mt-2 font-mono text-3xl tracking-[0.2em]">{policyNumber}</p>
            </div>
            <dl className="mx-auto max-w-sm space-y-2.5 text-left text-sm">
              <Row label="Plan" value={`${q?.plan.name} · ${price}`} />
              <Row label="Cover starts" value={new Date(`${values.startDate}T00:00`).toLocaleDateString("en-US", { dateStyle: "long" })} />
              <Row label="Documents sent to" value={values.email as string} />
            </dl>
          </div>
        )}

        {stepQuestions.length > 0 && (
          <div className="mt-10 grid gap-5 text-left sm:grid-cols-2">
            {stepQuestions.map((question) => (
              <Question key={question.name} q={question} control={form.control as unknown as Control} />
            ))}
          </div>
        )}

        {id === "quote" && q && (
          <div className="mt-8 space-y-8 text-left">
            <dl className="space-y-2.5 rounded-2xl border border-white/8 bg-white/[0.03] p-5 text-sm">
              <Row label={`${q.plan.name} base`} value={`${usd(q.plan.price)}/mo`} />
              {q.applied.map((r) => <Row key={r.label} label={r.label} value={`×${r.factor}`} muted />)}
              <Row label="Adjusted plan" value={`${usd(q.base)}/mo`} />
              {q.extras.map((x) => <Row key={x.id} label={x.name} value={`+${usd(x.price)}/mo`} />)}
              <div className="border-t border-dashed border-white/12 pt-2.5">
                <Row label="Monthly total" value={`${usd(q.monthly)}/mo`} strong />
              </div>
            </dl>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {[...q.plan.coverages, ...q.extras.map((x) => x.name)].map((cov) => (
                <li key={cov} className="text-muted-foreground flex items-center gap-2">
                  <Check className="size-4 text-white" />{cov}
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 px-4 pb-4">
        <div className="dock mx-auto flex max-w-xl items-center gap-2 rounded-[28px] p-2.5 pl-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {stepper.steps.map((s) => {
                const state = stepper.state(s.id);
                return (
                  <span
                    key={s.id}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-500",
                      state === "current" ? "w-5 bg-white" : "w-1.5",
                      state === "complete" && "bg-white/60",
                      state === "pending" && "bg-white/20",
                    )}
                  />
                );
              })}
            </div>
            <p className="text-muted-foreground mt-1.5 truncate text-xs">
              {stepper.index + 1}/{stepper.steps.length} · {price ? `Est. ${price}` : step.title}
            </p>
          </div>
          {!stepper.isFirst && !stepper.isLast && (
            <Button variant="ghost" className="size-12 rounded-full" onClick={() => stepper.prev()} aria-label="Back">
              <ArrowLeft className="size-5" />
            </Button>
          )}
          {stepper.isLast ? (
            <Button className="h-12 rounded-full px-6 text-base" onClick={restart}>New quote</Button>
          ) : (
            <Button className="h-12 gap-3 rounded-full pr-1.5 pl-6 text-base" disabled={!valid} onClick={next}>
              {id === "checkout" ? "Buy policy" : "Continue"}
              <span className="bg-primary-foreground text-primary grid size-9 place-items-center rounded-full">
                <ArrowRight className="size-4" />
              </span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, muted, strong }: { label: string; value: string; muted?: boolean; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", muted && "text-muted-foreground pl-3", strong && "text-base font-medium")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
