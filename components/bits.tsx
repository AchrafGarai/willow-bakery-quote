"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function Orb({ size = 28 }: { size?: number }) {
  return (
    <span className="orb" style={{ "--size": `${size}px` } as CSSProperties} aria-hidden="true">
      <span className="orb-swirl a" />
      <span className="orb-swirl b" />
      <span className="orb-core" />
      <span className="orb-shine" />
    </span>
  );
}

export type Row = { label: string; value: ReactNode; strong?: boolean; action?: ReactNode };

export function Rows({ title, rows }: { title?: string; rows: Row[] }) {
  return (
    <section>
      {title && <h2 className="label mb-1">{title}</h2>}
      <dl className="text-sm">
        {rows.map((r) => (
          <div key={r.label} className="border-line flex items-baseline justify-between gap-4 border-b py-2.5 last:border-0">
            <dt className={cn(r.strong ? "text-contrast font-semibold" : "text-fg")}>{r.label}</dt>
            <dd className={cn("text-contrast flex items-baseline gap-3 text-right tabular-nums", r.strong && "font-semibold")}>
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
  info: { icon: Info, box: "bg-bg-100 text-fg", iconClass: "text-secondary-text" },
  error: { icon: AlertCircle, box: "bg-red-50 text-red-900", iconClass: "text-red-700" },
  success: { icon: CheckCircle2, box: "bg-emerald-50 text-emerald-950", iconClass: "text-emerald-700" },
};

/** Status message: an icon and words carry the meaning, colour only reinforces it. */
export function Notice({ tone = "info", title, children, action }: { tone?: keyof typeof tones; title?: string; children?: ReactNode; action?: ReactNode }) {
  const t = tones[tone];
  const Icon = t.icon;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-2xl p-4 text-sm", t.box)}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", t.iconClass)} aria-hidden="true" />
      <div className="flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-pretty">{children}</div>}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}

/** Progress for simulated work: the orb plus stage messages read out politely. */
export function BusyPanel({ title, stages }: { title: string; stages: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, stages.length - 1)), 650);
    return () => clearInterval(t);
  }, [stages.length]);
  return (
    <div role="status" aria-live="polite" className="bg-bg-100 flex flex-col items-center gap-4 rounded-[var(--radius-media)] px-6 py-12 text-center">
      <Orb size={48} />
      <div>
        <p className="text-contrast font-semibold">{title}</p>
        <p className="text-secondary-text mt-1 text-sm">{stages[i]}…</p>
      </div>
    </div>
  );
}

export function PriceCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-bg-100 rounded-[var(--radius-media)] px-6 py-7 sm:px-10">
      <p className="label">{label}</p>
      {children}
    </div>
  );
}
