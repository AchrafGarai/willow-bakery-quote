"use client";

import { useState } from "react";
import { useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defineStepper } from "@stepperize/react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Croissant, ShieldCheck } from "lucide-react";
import { Question } from "@/components/question";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { questions, type QuestionDef } from "@/lib/data";
import { quote, type Answers } from "@/lib/quote";
import { cn } from "@/lib/utils";

const { useStepper } = defineStepper([
  { id: "business", title: "Business", description: "Tell us about your bakery." },
  { id: "operations", title: "Operations", description: "How you serve your customers shapes your risk." },
  { id: "plan", title: "Plan", description: "Pick the cover that fits, then add any extras." },
  { id: "quote", title: "Quote", description: "Here's your price, and how we got there." },
  { id: "checkout", title: "Checkout", description: "Almost done. This is a demo, so no real payment is taken." },
  { id: "confirmation", title: "Done", description: "Your policy is active." },
]);

const all = Object.values(questions).flat();
const schemaOf = (qs: QuestionDef[]) => z.object(Object.fromEntries(qs.map((q) => [q.name, q.schema])));
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export default function Home() {
  const stepper = useStepper();
  const form = useForm({
    mode: "onTouched",
    resolver: zodResolver(schemaOf(all)),
    defaultValues: Object.fromEntries(all.map((q) => [q.name, q.default])),
  });
  const [policyNumber, setPolicyNumber] = useState("");
  const values = form.watch();
  const id = stepper.current.id;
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
    <div className="flex-1">
      <header className="border-b bg-card/70">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-4">
          <div className="bg-primary text-primary-foreground grid size-9 place-items-center rounded-full">
            <Croissant className="size-5" />
          </div>
          <div>
            <p className="font-heading text-lg leading-tight">{(values.businessName as string) || "Your bakery"}</p>
            <p className="text-muted-foreground text-xs">Business insurance</p>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-6 py-8 lg:grid-cols-[1fr_300px]">
        <section className="min-w-0 space-y-6">
          <ol className="flex gap-1.5">
            {stepper.steps.map((s, i) => {
              const state = stepper.state(s.id);
              return (
                <li key={s.id} className="flex-1 space-y-1.5">
                  <div className={cn("h-1.5 rounded-full", state === "pending" ? "bg-border" : "bg-primary")} />
                  <p className={cn("hidden text-xs sm:block", state === "current" ? "font-medium" : "text-muted-foreground")}>
                    {i + 1}. {s.title}
                  </p>
                </li>
              );
            })}
          </ol>

          {id === "confirmation" ? (
            <Card className="text-center">
              <CardHeader className="items-center gap-3">
                <div className="bg-primary text-primary-foreground mx-auto grid size-14 place-items-center rounded-full">
                  <ShieldCheck className="size-7" />
                </div>
                <CardTitle className="font-heading text-3xl">You&apos;re covered, {(values.ownerName as string).split(" ")[0]}</CardTitle>
                <CardDescription>
                  Cover starts {new Date(`${values.startDate}T00:00`).toLocaleDateString("en-US", { dateStyle: "long" })}.
                  We&apos;ve sent your documents to {values.email as string}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-xs uppercase tracking-wide">Policy number</p>
                <p className="font-mono text-2xl font-semibold">{policyNumber}</p>
              </CardContent>
              <CardFooter className="justify-center">
                <Button variant="outline" onClick={restart}>Start a new quote</Button>
              </CardFooter>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <p className="text-muted-foreground text-xs">Step {stepper.index + 1} of {stepper.steps.length}</p>
                <CardTitle className="font-heading text-3xl">{stepper.current.title}</CardTitle>
                <CardDescription>{stepper.current.description}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                {id === "quote" && q && (
                  <div className="space-y-4 sm:col-span-2">
                    <div className="bg-secondary rounded-xl p-5">
                      <p className="text-muted-foreground text-sm">{q.plan.name}{q.extras.length > 0 && ` + ${q.extras.length} add-on${q.extras.length > 1 ? "s" : ""}`}</p>
                      <p className="font-heading text-5xl">{price}</p>
                      {values.annual ? <p className="text-muted-foreground text-sm">Equivalent to {usd(Math.round(q.annual / 12))}/mo</p> : null}
                    </div>
                    <dl className="space-y-2 text-sm">
                      <Row label={`${q.plan.name} base price`} value={`${usd(q.plan.price)}/mo`} />
                      {q.applied.map((r) => <Row key={r.label} label={r.label} value={`×${r.factor}`} muted />)}
                      <Row label="Adjusted plan price" value={`${usd(q.base)}/mo`} />
                      {q.extras.map((x) => <Row key={x.id} label={x.name} value={`+${usd(x.price)}/mo`} />)}
                      <Separator />
                      <Row label="Total" value={`${usd(q.monthly)}/mo`} strong />
                    </dl>
                  </div>
                )}
                {stepQuestions.map((question) => (
                  <Question key={question.name} q={question} control={form.control as unknown as Control} />
                ))}
              </CardContent>
              <CardFooter className="justify-between border-t">
                <Button variant="ghost" disabled={stepper.isFirst} onClick={() => stepper.prev()}>
                  <ArrowLeft /> Back
                </Button>
                <Button size="lg" disabled={!valid} onClick={next}>
                  {id === "checkout" ? <>Buy policy · {price}</> : <>Continue <ArrowRight /></>}
                </Button>
              </CardFooter>
            </Card>
          )}
        </section>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <Card size="sm">
            <CardHeader>
              <CardTitle className="font-heading text-lg">Your quote</CardTitle>
              <CardDescription>{values.businessName as string} · {values.city as string}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {q ? (
                <>
                  <div>
                    <p className="font-heading text-3xl">{price}</p>
                    <p className="text-muted-foreground">{q.plan.name}{values.annual ? ", billed annually" : ", billed monthly"}</p>
                  </div>
                  <Separator />
                  <ul className="space-y-1.5">
                    {[...q.plan.coverages, ...q.extras.map((x) => x.name)].map((c) => (
                      <li key={c} className="flex gap-1.5"><Check className="text-primary size-4 shrink-0" />{c}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-muted-foreground">Your price appears here once you pick a plan.</p>
              )}
            </CardContent>
          </Card>
        </aside>
      </main>
    </div>
  );
}

function Row({ label, value, muted, strong }: { label: string; value: string; muted?: boolean; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", muted && "text-muted-foreground pl-3", strong && "text-base font-semibold")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
