import { z } from "zod";

export type Option = { value: string; label: string; description?: string };
export type QuestionDef = {
  name: string;
  label: string;
  type: "text" | "email" | "number" | "date" | "switch" | "checkbox" | "radio" | "checkboxes";
  schema: z.ZodType;
  default: unknown;
  options?: Option[];
};

export const plans = [
  { id: "essentials", name: "Essentials", price: 89, coverages: ["General Liability $1M", "Product Liability $1M"] },
  { id: "pro", name: "Bakery Pro", price: 149, coverages: ["General Liability $1M", "Product Liability $1M", "Property $100k", "Business Interruption"] },
  { id: "full", name: "Full Oven", price: 229, coverages: ["General Liability $1M", "Product Liability $1M", "Property $100k", "Business Interruption", "Workers' Comp", "Auto"] },
];

export const addOns = [
  { id: "equipment", name: "Equipment Breakdown", price: 18 },
  { id: "spoilage", name: "Food Spoilage", price: 12 },
  { id: "liquor", name: "Liquor Liability", price: 25 },
  { id: "cyber", name: "Cyber", price: 15 },
];

const text = z.string().min(1, "Required");
const count = z.number({ error: "Enter a number" }).min(0);

export const questions: Record<string, QuestionDef[]> = {
  business: [
    { name: "businessName", label: "Business name", type: "text", schema: text, default: "Willow Bakery" },
    { name: "ownerName", label: "Owner", type: "text", schema: text, default: "Maya Torres" },
    { name: "city", label: "City", type: "text", schema: text, default: "Austin, Texas" },
    { name: "yearsOpen", label: "Years open", type: "number", schema: count, default: 4 },
    { name: "employees", label: "Employees", type: "number", schema: count, default: 6 },
    { name: "revenue", label: "Annual revenue ($)", type: "number", schema: count, default: 420000 },
  ],
  operations: [
    { name: "cafeSeating", label: "Café seating", type: "switch", schema: z.boolean(), default: true },
    { name: "delivery", label: "Delivery", type: "switch", schema: z.boolean(), default: true },
    { name: "events", label: "Events / catering", type: "switch", schema: z.boolean(), default: true },
    { name: "equipmentValue", label: "Equipment value ($)", type: "number", schema: count, default: 85000 },
    { name: "premises", label: "Premises", type: "radio", schema: text, default: "lease",
      options: [{ value: "own", label: "Owns" }, { value: "lease", label: "Leases" }] },
  ],
  plan: [
    { name: "plan", label: "Plan", type: "radio", schema: z.string().min(1, "Pick a plan"), default: "",
      options: plans.map((p) => ({ value: p.id, label: `${p.name} · $${p.price}/mo`, description: p.coverages.join(", ") })) },
    { name: "addOns", label: "Add-ons", type: "checkboxes", schema: z.array(z.string()), default: [],
      options: addOns.map((a) => ({ value: a.id, label: `${a.name} · +$${a.price}/mo` })) },
  ],
  quote: [{ name: "annual", label: "Pay annually (10% off)", type: "switch", schema: z.boolean(), default: false }],
  checkout: [
    { name: "email", label: "Email", type: "email", schema: z.email(), default: "maya@willowbakery.com" },
    { name: "cardNumber", label: "Card number (fake)", type: "text", schema: z.string().regex(/^\d{16}$/, "16 digits"), default: "" },
    { name: "startDate", label: "Start date", type: "date", schema: text, default: "" },
    { name: "terms", label: "I accept the terms", type: "checkbox", schema: z.literal(true, "Required"), default: false },
  ],
};
