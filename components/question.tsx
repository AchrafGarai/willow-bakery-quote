"use client";

import { Controller, type Control } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import type { QuestionDef } from "@/lib/data";

export function Question({ q, control }: { q: QuestionDef; control: Control }) {
  return (
    <Controller
      name={q.name}
      control={control}
      render={({ field, fieldState }) => {
        const toggle = q.type === "switch" || q.type === "checkbox";
        const Toggle = q.type === "switch" ? Switch : Checkbox;
        return (
          <Field orientation={toggle ? "horizontal" : "vertical"} data-invalid={fieldState.invalid}>
            {toggle && <Toggle id={q.name} checked={field.value} onCheckedChange={field.onChange} />}
            <FieldLabel htmlFor={q.name}>{q.label}</FieldLabel>
            {q.type === "radio" && (
              <RadioGroup value={field.value} onValueChange={field.onChange}>
                {q.options!.map((o) => (
                  <Field key={o.value} orientation="horizontal">
                    <RadioGroupItem id={o.value} value={o.value} />
                    <FieldLabel htmlFor={o.value}>{o.label}</FieldLabel>
                    {o.description && <FieldDescription>{o.description}</FieldDescription>}
                  </Field>
                ))}
              </RadioGroup>
            )}
            {q.type === "checkboxes" &&
              q.options!.map((o) => (
                <Field key={o.value} orientation="horizontal">
                  <Checkbox
                    id={o.value}
                    checked={field.value.includes(o.value)}
                    onCheckedChange={(on) =>
                      field.onChange(on ? [...field.value, o.value] : field.value.filter((v: string) => v !== o.value))
                    }
                  />
                  <FieldLabel htmlFor={o.value}>{o.label}</FieldLabel>
                </Field>
              ))}
            {["text", "email", "number", "date"].includes(q.type) && (
              <Input
                id={q.name}
                type={q.type}
                {...field}
                value={Number.isNaN(field.value) ? "" : field.value}
                onChange={(e) => field.onChange(q.type === "number" ? e.target.valueAsNumber : e.target.value)}
              />
            )}
            <FieldError errors={[fieldState.error]} />
          </Field>
        );
      }}
    />
  );
}
