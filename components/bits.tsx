"use client";

import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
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

export function PriceCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="well px-6 py-7 sm:px-8">
      <p className="eyebrow">{label}</p>
      {children}
    </div>
  );
}
