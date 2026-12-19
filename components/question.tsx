"use client";

import type { ReactNode } from "react";
import { Controller, type Control } from "react-hook-form";
import { Info } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import type { Option, QuestionDef } from "@/lib/data";

function Choice({ id, o, children }: { id: string; o: Option; children: ReactNode }) {
  return (
    <label htmlFor={id} className="choice">
      <span className="flex-1">
        <span className="text-ink block font-medium">{o.label}</span>
        {o.meta && <span className="text-ink text-label mt-0.5 block">{o.meta}</span>}
        {o.description && <span className="text-subtle text-label mt-1 block text-pretty">{o.description}</span>}
      </span>
      {children}
    </label>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} className="error-text mt-1.5">{message}</p>;
}

export function Question({ q, control, disabled }: { q: QuestionDef; control: Control; disabled?: boolean }) {
  return (
    <Controller
      name={q.name}
      control={control}
      render={({ field, fieldState }) => {
        const span = q.wide && "sm:col-span-2";
        const errorId = `${q.name}-error`;
        const hintId = `${q.name}-hint`;
        const error = <FieldError id={errorId} message={fieldState.error?.message} />;
        const note = q.note && (
          <p className="notice mt-3">
            <Info className="notice-icon mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {q.note}
          </p>
        );

        if (q.type === "radio" || q.type === "checkboxes") {
          const cards = q.options!.map((o) => {
            const id = `${q.name}-${o.value}`;
            const toggle = (on: boolean) =>
              field.onChange(on ? [...field.value, o.value] : field.value.filter((v: string) => v !== o.value));
            return (
              <Choice key={o.value} id={id} o={o}>
                {q.type === "radio" ? (
                  <RadioGroupItem id={id} value={o.value} className="mt-0.5" />
                ) : (
                  <Checkbox id={id} checked={field.value.includes(o.value)} onCheckedChange={toggle} className="mt-0.5" />
                )}
              </Choice>
            );
          });
          return (
            <fieldset className={cn(span)} aria-describedby={fieldState.error ? errorId : undefined} disabled={disabled}>
              <legend className="field-label mb-1">{q.label}</legend>
              {q.description && <p className="eyebrow mb-3 font-normal">{q.description}</p>}
              {q.type === "radio" ? (
                <RadioGroup value={field.value} onValueChange={field.onChange} aria-invalid={fieldState.invalid} className="mt-2 grid gap-2 sm:grid-cols-2">
                  {cards}
                </RadioGroup>
              ) : (
                <div className="mt-2 grid gap-2">{cards}</div>
              )}
              {error}
              {note}
            </fieldset>
          );
        }

        if (q.type === "checkbox") {
          return (
            <div className={cn(span)}>
              <label htmlFor={q.name} className="text-label flex items-start gap-2.5">
                <Checkbox id={q.name} checked={!!field.value} onCheckedChange={field.onChange} className="mt-0.5" />
                {q.label}
              </label>
              {error}
            </div>
          );
        }

        const empty = field.value == null || Number.isNaN(field.value);
        return (
          <div className={cn(span)}>
            <label htmlFor={q.name} className="field-label">{q.label}</label>
            <div className="relative mt-1.5">
              {q.format === "gbp" && (
                <span className="text-faint pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" aria-hidden="true">£</span>
              )}
              <Input
                id={q.name}
                type={q.type}
                ref={field.ref}
                name={field.name}
                onBlur={field.onBlur}
                disabled={disabled}
                value={empty ? "" : field.value}
                onChange={(e) =>
                  field.onChange(q.type === "number" ? (e.target.value === "" ? null : e.target.valueAsNumber) : e.target.value)
                }
                inputMode={q.type === "number" ? (q.format === "gbp" ? "decimal" : "numeric") : undefined}
                placeholder={q.placeholder}
                autoComplete={q.autoComplete}
                min={q.min}
                aria-invalid={fieldState.invalid}
                aria-describedby={[q.description && hintId, fieldState.error && errorId].filter(Boolean).join(" ") || undefined}
                className={cn(q.format === "gbp" && "field-prefix")}
              />
            </div>
            {q.description && <p id={hintId} className="eyebrow mt-1.5 font-normal">{q.description}</p>}
            {error}
          </div>
        );
      }}
    />
  );
}
