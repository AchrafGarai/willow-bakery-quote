"use client";

import { useState } from "react";
import { useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defineStepper } from "@stepperize/react";
import { z } from "zod";
import { Question } from "@/components/question";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { questions, type QuestionDef } from "@/lib/data";
import { quote, type Answers } from "@/lib/quote";

const { useStepper } = defineStepper([
  { id: "business", title: "Business info" },
  { id: "operations", title: "Operations" },
  { id: "plan", title: "Plan" },
  { id: "quote", title: "Quote" },
  { id: "checkout", title: "Checkout" },
  { id: "confirmation", title: "Confirmation" },
]);

const all = Object.values(questions).flat();
const schemaOf = (qs: QuestionDef[]) => z.object(Object.fromEntries(qs.map((q) => [q.name, q.schema])));

export default function Home() {
  const stepper = useStepper();
  const form = useForm({
    mode: "onTouched",
    resolver: zodResolver(schemaOf(all)),
    defaultValues: Object.fromEntries(all.map((q) => [q.name, q.default])),
  });
  const [policyNumber, setPolicyNumber] = useState("");
  const values = form.watch();
  const stepQuestions = questions[stepper.current.id] ?? [];
  const valid = schemaOf(stepQuestions).safeParse(values).success;
  const q = values.plan ? quote(values as Answers) : null;

  return (
    <main className="mx-auto w-full max-w-xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>
            Willow Bakery · Step {stepper.index + 1} of {stepper.steps.length}: {stepper.current.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {stepper.current.id === "confirmation" && (
            <p>
              Policy <b>{policyNumber}</b> starts {values.startDate as string}. Confirmation sent to {values.email as string}.
            </p>
          )}
          {q && ["quote", "confirmation"].includes(stepper.current.id) && (
            <ul>
              <li>{q.plan.name}: ${q.plan.price}/mo × {q.factor.toFixed(2)} risk factor</li>
              <li>Covers: {q.plan.coverages.join(", ")}</li>
              {q.extras.map((x) => <li key={x.id}>+ {x.name}: ${x.price}/mo</li>)}
              <li className="font-semibold">Total: {values.annual ? `$${q.annual}/year` : `$${q.monthly}/month`}</li>
            </ul>
          )}
          {stepQuestions.map((question) => (
            <Question key={question.name} q={question} control={form.control as unknown as Control} />
          ))}
        </CardContent>
        {!stepper.isLast && (
          <CardFooter className="justify-between">
            <Button variant="outline" disabled={stepper.isFirst} onClick={() => stepper.prev()}>Back</Button>
            <Button
              disabled={!valid}
              onClick={() => {
                if (stepper.current.id === "checkout") setPolicyNumber(`WB-${Math.floor(100000 + Math.random() * 900000)}`);
                stepper.next();
              }}
            >
              {stepper.current.id === "checkout" ? "Buy policy" : "Next"}
            </Button>
          </CardFooter>
        )}
      </Card>
    </main>
  );
}
