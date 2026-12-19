"use client";

import type { ReactNode } from "react";
import { Controller, type Control } from "react-hook-form";
import { Check } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { Option, QuestionDef } from "@/lib/data";

function ChoiceCard({ id, o, children }: { id: string; o: Option; children: ReactNode }) {
  return (
    <FieldLabel htmlFor={id} className="choice rounded-2xl! border-white/10">
      <Field orientation="horizontal">
        <FieldContent>
          <FieldTitle>{o.label}</FieldTitle>
          {o.features && (
            <p className="font-heading my-1 text-4xl">
              {o.meta}<span className="text-muted-foreground font-sans text-sm"> /mo</span>
            </p>
          )}
          {o.description && <FieldDescription>{o.description}</FieldDescription>}
          {o.features && (
            <ul className="mt-2 space-y-1 text-sm">
              {o.features.map((f) => (
                <li key={f} className="text-muted-foreground flex gap-1.5"><Check className="size-4 shrink-0 text-white/70" />{f}</li>
              ))}
            </ul>
          )}
        </FieldContent>
        {o.meta && !o.features && <span className="text-sm font-medium whitespace-nowrap">{o.meta}</span>}
        {children}
      </Field>
    </FieldLabel>
  );
}

export function Question({ q, control }: { q: QuestionDef; control: Control }) {
  return (
    <Controller
      name={q.name}
      control={control}
      render={({ field, fieldState }) => {
        const span = q.wide && "sm:col-span-2";
        const error = <FieldError errors={[fieldState.error]} />;

        if (q.type === "radio" || q.type === "checkboxes") {
          const cols = q.options!.some((o) => o.features) ? "sm:grid-cols-3" : "sm:grid-cols-2";
          const cards = q.options!.map((o) => {
            const id = `${q.name}-${o.value}`;
            const on = q.type === "radio" ? field.value === o.value : field.value.includes(o.value);
            const toggle = (checked: boolean) =>
              field.onChange(checked ? [...field.value, o.value] : field.value.filter((v: string) => v !== o.value));
            return (
              <ChoiceCard key={o.value} id={id} o={o}>
                {q.type === "radio" ? (
                  <RadioGroupItem id={id} value={o.value} />
                ) : (
                  <Checkbox id={id} checked={on} onCheckedChange={toggle} />
                )}
              </ChoiceCard>
            );
          });
          return (
            <FieldSet className={cn(span)} data-invalid={fieldState.invalid}>
              <FieldLegend className="text-muted-foreground text-xs! font-normal tracking-[0.18em] uppercase">{q.label}</FieldLegend>
              {q.description && <FieldDescription>{q.description}</FieldDescription>}
              {q.type === "radio" ? (
                <RadioGroup value={field.value} onValueChange={field.onChange} className={cn("grid gap-3", cols)}>
                  {cards}
                </RadioGroup>
              ) : (
                <div className={cn("grid gap-3", cols)}>{cards}</div>
              )}
              {error}
            </FieldSet>
          );
        }

        if (q.type === "switch") {
          return (
            <div className={cn(span)}>
              <ChoiceCard id={q.name} o={{ value: q.name, label: q.label, description: q.description }}>
                <Switch id={q.name} checked={field.value} onCheckedChange={field.onChange} />
              </ChoiceCard>
            </div>
          );
        }

        if (q.type === "checkbox") {
          return (
            <Field orientation="horizontal" className={cn(span)} data-invalid={fieldState.invalid}>
              <Checkbox id={q.name} checked={field.value} onCheckedChange={field.onChange} />
              <FieldLabel htmlFor={q.name} className="text-muted-foreground font-normal">{q.label}</FieldLabel>
            </Field>
          );
        }

        return (
          <Field className={cn(span)} data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={q.name} className="text-muted-foreground font-normal">{q.label}</FieldLabel>
            <Input
              id={q.name}
              type={q.type}
              className="h-12 rounded-xl px-4 text-base dark:bg-white/[0.03]"
              {...field}
              value={Number.isNaN(field.value) ? "" : field.value}
              onChange={(e) => field.onChange(q.type === "number" ? e.target.valueAsNumber : e.target.value)}
              aria-invalid={fieldState.invalid}
            />
            {q.description && <FieldDescription>{q.description}</FieldDescription>}
            {error}
          </Field>
        );
      }}
    />
  );
}
