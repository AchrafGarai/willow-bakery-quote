"use client";

import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AlertCircle, Check, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** CSS halftone (see `halftone` in app/theme.css). Pass `src` for a picture; without it, a lit sphere. */
export function Halftone({ size = 64, src, spin, className }: { size?: number; src?: string; spin?: boolean; className?: string }) {
  const style = { width: size, height: size, ...(src && { "--halftone-src": `url(${src})` }) } as CSSProperties;
  return (
    <span className={cn("halftone", !src && "halftone-sphere", spin && "halftone-spin", className)} style={style} aria-hidden="true">
      <span className="halftone-render" />
    </span>
  );
}

/** Heading text where *starred* words take Corgi's italic serif accent. */
export function Accented({ text }: { text: string }) {
  return text.split(/\*([^*]+)\*/).map((part, i) =>
    i % 2 ? <em key={i} className="serif-accent">{part}</em> : <Fragment key={i}>{part}</Fragment>,
  );
}

export type Row = { label: string; value: ReactNode; strong?: boolean; action?: ReactNode };

export function Rows({ title, rows }: { title?: string; rows: Row[] }) {
  return (
    <section>
      {title && <h2 className="eyebrow mb-1">{title}</h2>}
      <dl className="text-label">
        {rows.map((r) => (
          <div key={r.label} className="hairline flex items-baseline justify-between gap-4 border-b py-3 last:border-0">
            <dt className={cn(r.strong ? "text-ink font-medium" : "text-subtle")}>{r.label}</dt>
            <dd className={cn("text-ink flex items-baseline gap-3 text-right tabular-nums", r.strong && "font-medium")}>
              {r.value}
              {r.action}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const tones = {
  info: { icon: Info, box: "", iconClass: "notice-icon" },
  error: { icon: AlertCircle, box: "notice-error", iconClass: "notice-icon-error" },
  success: { icon: CheckCircle2, box: "notice-success", iconClass: "notice-icon-success" },
};

/** Status message: an icon and words carry the meaning, colour only reinforces it. */
export function Notice({ tone = "info", title, children, action }: { tone?: keyof typeof tones; title?: string; children?: ReactNode; action?: ReactNode }) {
  const t = tones[tone];
  const Icon = t.icon;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("notice", t.box)}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", t.iconClass)} aria-hidden="true" />
      <div className="flex-1 space-y-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="text-pretty">{children}</div>}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}

/** Progress for simulated work: a moving halftone plus stage messages read out politely. */
export function BusyPanel({ title, stages }: { title: string; stages: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, stages.length - 1)), 650);
    return () => clearInterval(t);
  }, [stages.length]);
  return (
    <div role="status" aria-live="polite" className="well flex flex-col items-center gap-4 px-6 py-12 text-center">
      <Halftone size={72} spin />
      <div>
        <p className="text-ink font-medium">{title}</p>
        <p className="eyebrow mt-1">{stages[i]}…</p>
      </div>
    </div>
  );
}

export function PriceCard({ label, mark, children }: { label: string; mark?: string; children: ReactNode }) {
  return (
    <div className="highlight px-6 py-7 sm:px-8">
      {mark && <span className="price-mark" aria-hidden="true">{mark}</span>}
      <p className="eyebrow">{label}</p>
      {children}
    </div>
  );
}

type StepGroup = { name: string; steps: { id: string; title: string }[] };

/** Where you are in the journey: a list beside the panel on wide screens, a bar above it on small ones. */
export function StepList({ groups, current }: { groups: StepGroup[]; current: string }) {
  const order = groups.flatMap((g) => g.steps.map((s) => s.id));
  const at = order.indexOf(current);
  const state = (id: string) => {
    const i = order.indexOf(id);
    return at === -1 || i < at ? "done" : i === at ? "current" : "upcoming";
  };
  const group = groups.find((g) => g.steps.some((s) => s.id === current));
  const inGroup = group?.steps.findIndex((s) => s.id === current) ?? -1;

  return (
    <>
      <nav aria-label="Progress" className="step-nav">
        {groups.map((g) => (
          <div key={g.name} className="step-group">
            <p className="eyebrow mb-2">{g.name}</p>
            <ol>
              {g.steps.map((s, i) => {
                const st = state(s.id);
                return (
                  <li key={s.id} className="step-item" data-state={st} aria-current={st === "current" ? "step" : undefined}>
                    <span className="step-dot">{st === "done" ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : i + 1}</span>
                    {s.title}
                    {st === "done" && <span className="sr-only"> (done)</span>}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </nav>

      {group && (
        <div className="step-compact">
          <p className="eyebrow">
            {group.name} · Step {inGroup + 1} of {group.steps.length} · {group.steps[inGroup].title}
          </p>
          <div className="mt-3 flex gap-1" aria-hidden="true">
            {group.steps.map((s, i) => <span key={s.id} className="progress-seg" data-done={i <= inGroup ? "" : undefined} />)}
          </div>
        </div>
      )}
    </>
  );
}
