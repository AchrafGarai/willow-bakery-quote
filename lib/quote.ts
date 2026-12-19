import { addOns, plans } from "./data";

export type Answers = {
  plan: string; addOns: string[]; revenue: number; employees: number; equipmentValue: number;
  delivery: boolean; events: boolean; cafeSeating: boolean;
};

const rules = [
  { label: "Revenue over $250k", factor: 1.15, applies: (a: Answers) => a.revenue > 250_000 },
  { label: "More than 5 employees", factor: 1.1, applies: (a: Answers) => a.employees > 5 },
  { label: "Delivery", factor: 1.08, applies: (a: Answers) => a.delivery },
  { label: "Events & catering", factor: 1.1, applies: (a: Answers) => a.events },
  { label: "Café seating", factor: 1.05, applies: (a: Answers) => a.cafeSeating },
  { label: "Equipment over $50k", factor: 1.05, applies: (a: Answers) => a.equipmentValue > 50_000 },
];

export function quote(a: Answers) {
  const plan = plans.find((p) => p.id === a.plan)!;
  const extras = addOns.filter((x) => a.addOns.includes(x.id));
  const applied = rules.filter((r) => r.applies(a));
  const factor = applied.reduce((f, r) => f * r.factor, 1);
  const base = plan.price * factor;
  const monthly = base + extras.reduce((s, x) => s + x.price, 0);
  return { plan, extras, applied, factor, base: Math.round(base), monthly: Math.round(monthly), annual: Math.round(monthly * 12 * 0.9) };
}
