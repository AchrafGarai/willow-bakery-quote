"use client";

import { useState } from "react";
import { useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defineStepper } from "@stepperize/react";
import { z } from "zod";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Question } from "@/components/question";
import { questions, type QuestionDef } from "@/lib/data";
import { quote, type Answers } from "@/lib/quote";
import { cn } from "@/lib/utils";

const { useStepper } = defineStepper([
  { id: "business", title: "Business", heading: "Tell us about your bakery", description: "A few basics so we can size your cover." },
  { id: "operations", title: "Operations", heading: "How you serve customers", description: "Seating, delivery and events each change your risk." },
  { id: "plan", title: "Cover", heading: "Choose your cover", description: "Pick a plan, then add any extras you need." },
  { id: "quote", title: "Quote", heading: "Your quote", description: "Here's your price and how we worked it out." },
  { id: "checkout", title: "Checkout", heading: "Checkout", description: "Demo only. No real payment is taken." },
  { id: "confirmation", title: "Done", heading: "You're covered", description: "" },
]);

const all = Object.values(questions).flat();
const schemaOf = (qs: QuestionDef[]) => z.object(Object.fromEntries(qs.map((q) => [q.name, q.schema])));
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

function Orb({ size = 28 }: { size?: number }) {
  return (
    <span className="orb" style={{ "--size": `${size}px` } as React.CSSProperties} aria-hidden="true">
      <span className="orb-swirl a" />
      <span className="orb-swirl b" />
      <span className="orb-core" />
      <span className="orb-shine" />
    </span>
  );
}

function Rows({ rows }: { rows: [string, string, boolean?][] }) {
  return (
    <table className="w-full text-sm tabular-nums">
      <tbody>
        {rows.map(([label, value, strong]) => (
          <tr key={label} className="border-line border-b last:border-0">
            <td className={cn("py-2.5", strong ? "text-contrast font-semibold" : "text-fg")}>{label}</td>
            <td className={cn("py-2.5 text-right whitespace-nowrap", strong ? "text-contrast font-semibold" : "text-contrast")}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
    <>
      <header className="container-narrow flex min-h-[60px] items-center justify-between py-2">
        <span className="text-brand-text text-lg font-bold tracking-tight">Corgi</span>
        <span className="text-secondary-text text-sm">Willow Bakery</span>
      </header>

      <main key={id} className="container-narrow pt-10 pb-24 sm:pt-14">
        <div className="rise" style={{ "--i": 0 } as React.CSSProperties}>
          <p className="label">Step {stepper.index + 1} of {stepper.steps.length} · {step.title}</p>
          <div className="mt-3 flex gap-1" aria-hidden="true">
            {stepper.steps.map((s) => (
              <span
                key={s.id}
                className={cn("h-1 flex-1 rounded-full transition-colors duration-500", stepper.state(s.id) === "pending" ? "bg-bg-300" : "bg-contrast")}
              />
            ))}
          </div>
        </div>

        {id === "confirmation" && (
          <div className="rise mt-12" style={{ "--i": 1 } as React.CSSProperties}>
            <Orb size={56} />
          </div>
        )}

        <h1 className="rise mt-8 text-[1.75rem] leading-tight tracking-[-0.02em] sm:text-[2rem]" style={{ "--i": 1 } as React.CSSProperties}>
          {id === "confirmation" ? `You're covered, ${(values.ownerName as string).split(" ")[0]}` : step.heading}
        </h1>
        {step.description && (
          <p className="rise mt-2 text-pretty" style={{ "--i": 2 } as React.CSSProperties}>{step.description}</p>
        )}

        <div className="rise mt-10" style={{ "--i": 3 } as React.CSSProperties}>
          {id === "quote" && q && (
            <div className="mb-10 space-y-8">
              <div className="bg-bg-100 rounded-[var(--radius-media)] px-6 py-8 sm:px-10">
                <p className="label">{q.plan.name}{q.extras.length > 0 && ` + ${q.extras.map((x) => x.name).join(", ")}`}</p>
                <p className="text-contrast mt-1 text-5xl font-semibold tracking-[-0.03em] tabular-nums">
                  {values.annual ? usd(q.annual) : usd(q.monthly)}
                  <span className="text-secondary-text text-lg font-normal tracking-normal">{values.annual ? " /year" : " /month"}</span>
                </p>
                {values.annual ? <p className="text-secondary-text mt-1 text-sm">About {usd(Math.round(q.annual / 12))} a month</p> : null}
              </div>
              <div>
                <h2 className="label mb-1">How we priced it</h2>
                <Rows
                  rows={[
                    [`${q.plan.name} base price`, `${usd(q.plan.price)}/mo`],
                    ...q.applied.map((r): [string, string] => [r.label, `×${r.factor}`]),
                    ...q.extras.map((x): [string, string] => [x.name, `+${usd(x.price)}/mo`]),
                    ["Monthly total", `${usd(q.monthly)}/mo`, true],
                  ]}
                />
              </div>
              <div>
                <h2 className="label mb-1">What&apos;s covered</h2>
                <Rows rows={[...q.plan.coverages, ...q.extras.map((x) => x.name)].map((c): [string, string] => [c, "Included"])} />
              </div>
            </div>
          )}

          {id === "confirmation" && q && (
            <div className="space-y-8">
              <div className="bg-bg-100 rounded-[var(--radius-media)] px-6 py-8 sm:px-10">
                <p className="label">Policy number</p>
                <p className="text-contrast mt-1 font-mono text-3xl font-semibold tracking-wider">{policyNumber}</p>
              </div>
              <Rows
                rows={[
                  ["Plan", q.plan.name],
                  ["Price", price!],
                  ["Cover starts", new Date(`${values.startDate}T00:00`).toLocaleDateString("en-US", { dateStyle: "long" })],
                  ["Documents sent to", values.email as string],
                ]}
              />
            </div>
          )}

          {stepQuestions.length > 0 && (
            <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
              {stepQuestions.map((question) => (
                <Question key={question.name} q={question} control={form.control as unknown as Control} />
              ))}
            </div>
          )}
        </div>

        <div className="border-line mt-12 flex items-center justify-between border-t pt-6">
          {stepper.isLast ? (
            <button className="btn" onClick={restart}>Start a new quote</button>
          ) : (
            <>
              <button className="btn" disabled={stepper.isFirst} onClick={() => stepper.prev()}>
                <ArrowLeft className="size-4" /> Back
              </button>
              <div className="flex items-center gap-4">
                {price && <span className="text-secondary-text hidden text-sm tabular-nums sm:inline">{price}</span>}
                <button className="btn btn-solid" disabled={!valid} onClick={next}>
                  {id === "checkout" ? `Buy policy · ${price}` : "Continue"} <ArrowRight className="size-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
