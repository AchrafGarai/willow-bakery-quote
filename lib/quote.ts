import { addOns, plans } from "./data";

export type Answers = {
  plan: string; addOns: string[]; revenue: number; employees: number; equipmentValue: number;
  delivery: boolean; events: boolean; cafeSeating: boolean;
};

export function quote(a: Answers) {
  const plan = plans.find((p) => p.id === a.plan)!;
  const extras = addOns.filter((x) => a.addOns.includes(x.id));
  const factor = [
    a.revenue > 250_000 && 1.15,
    a.employees > 5 && 1.1,
    a.delivery && 1.08,
    a.events && 1.1,
    a.cafeSeating && 1.05,
    a.equipmentValue > 50_000 && 1.05,
  ].reduce<number>((f, m) => f * (m || 1), 1);
  const monthly = plan.price * factor + extras.reduce((s, x) => s + x.price, 0);
  return { plan, extras, factor, monthly: Math.round(monthly), annual: Math.round(monthly * 12 * 0.9) };
}
