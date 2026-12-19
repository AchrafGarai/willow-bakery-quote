"use client";

import type { ReactNode } from "react";
import { Controller, type Control } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { Option, QuestionDef } from "@/lib/data";

function Choice({ id, o, children }: { id: string; o: Option; children: ReactNode }) {
  return (
    <label htmlFor={id} className="choice">
      <span className="flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-contrast font-medium">{o.label}</span>
          {o.meta && !o.features && <span className="text-secondary-text text-sm tabular-nums">{o.meta}</span>}
        </span>
        {o.features && (
          <span className="text-contrast mt-1 block text-2xl font-semibold tracking-tight">
            {o.meta}<span className="text-secondary-text text-sm font-normal"> /mo</span>
          </span>
        )}
        {o.description && <span className="text-secondary-text mt-0.5 block text-sm">{o.description}</span>}
        {o.features && (
          <span className="mt-3 block space-y-1 text-sm">
            {o.features.map((f) => <span key={f} className="block">{f}</span>)}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

export function Question({ q, control }: { q: QuestionDef; control: Control }) {
  return (
    <Controller
      name={q.name}
      control={control}
      render={({ field, fieldState }) => {
        const span = q.wide && "sm:col-span-2";
        const error = fieldState.error && <p className="text-destructive mt-1.5 text-sm">{fieldState.error.message}</p>;

        if (q.type === "radio" || q.type === "checkboxes") {
          const cols = q.options!.some((o) => o.features) ? "sm:grid-cols-3" : "sm:grid-cols-2";
          const cards = q.options!.map((o) => {
            const id = `${q.name}-${o.value}`;
            const toggle = (on: boolean) =>
              field.onChange(on ? [...field.value, o.value] : field.value.filter((v: string) => v !== o.value));
            return (
              <Choice key={o.value} id={id} o={o}>
                {q.type === "radio" ? (
                  <RadioGroupItem id={id} value={o.value} className="data-checked:bg-brand data-checked:border-brand mt-0.5" />
                ) : (
                  <Checkbox id={id} checked={field.value.includes(o.value)} onCheckedChange={toggle} className="data-checked:bg-brand data-checked:border-brand mt-0.5" />
                )}
              </Choice>
            );
          });
          return (
            <fieldset className={cn(span)}>
              <legend className="label mb-1">{q.label}</legend>
              {q.description && <p className="text-secondary-text mb-3 text-sm">{q.description}</p>}
              {q.type === "radio" ? (
                <RadioGroup value={field.value} onValueChange={field.onChange} className={cn("mt-2 grid gap-2.5", cols)}>
                  {cards}
                </RadioGroup>
              ) : (
                <div className={cn("mt-2 grid gap-2.5", cols)}>{cards}</div>
              )}
              {error}
            </fieldset>
          );
        }

        if (q.type === "switch") {
          return (
            <div className={cn(span)}>
              <Choice id={q.name} o={{ value: q.name, label: q.label, description: q.description }}>
                <Switch id={q.name} checked={field.value} onCheckedChange={field.onChange} className="data-checked:bg-brand data-checked:border-brand mt-0.5" />
              </Choice>
            </div>
          );
        }

        if (q.type === "checkbox") {
          return (
            <label htmlFor={q.name} className={cn("flex items-center gap-2.5 text-sm", span)}>
              <Checkbox id={q.name} checked={field.value} onCheckedChange={field.onChange} className="data-checked:bg-brand data-checked:border-brand" />
              {q.label}
            </label>
          );
        }

        return (
          <div className={cn(span)}>
            <label htmlFor={q.name} className="label">{q.label}</label>
            <Input
              id={q.name}
              type={q.type}
              {...field}
              value={Number.isNaN(field.value) ? "" : field.value}
              onChange={(e) => field.onChange(q.type === "number" ? e.target.valueAsNumber : e.target.value)}
              aria-invalid={fieldState.invalid}
              className="bg-bg-100 text-contrast focus-visible:ring-brand/25 focus-visible:border-brand mt-1.5 h-11 rounded-xl border-transparent px-3.5 text-[0.9375rem] shadow-none"
            />
            {q.description && <p className="text-secondary-text mt-1.5 text-sm">{q.description}</p>}
            {error}
          </div>
        );
      }}
    />
  );
}
