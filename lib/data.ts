import { z } from "zod";

export type Option = { value: string; label: string; description?: string; meta?: string; features?: string[] };
export type QuestionDef = {
  name: string;
  label: string;
  description?: string;
  type: "text" | "email" | "number" | "date" | "switch" | "checkbox" | "radio" | "checkboxes";
  schema: z.ZodType;
  default: unknown;
  options?: Option[];
  wide?: boolean;
};

export const plans = [
  { id: "essentials", name: "Essentials", price: 89, tagline: "The legal must-haves", coverages: ["General Liability $1M", "Product Liability $1M"] },
  { id: "pro", name: "Bakery Pro", price: 149, tagline: "Protect the shop itself", coverages: ["General Liability $1M", "Product Liability $1M", "Property $100k", "Business Interruption"] },
  { id: "full", name: "Full Oven", price: 229, tagline: "Staff and vans covered too", coverages: ["General Liability $1M", "Product Liability $1M", "Property $100k", "Business Interruption", "Workers' Comp", "Auto"] },
];

export const addOns = [
  { id: "equipment", name: "Equipment Breakdown", price: 18, description: "Ovens, mixers and fridges" },
  { id: "spoilage", name: "Food Spoilage", price: 12, description: "Stock lost to power cuts" },
  { id: "liquor", name: "Liquor Liability", price: 25, description: "If you serve alcohol at events" },
  { id: "cyber", name: "Cyber", price: 15, description: "Card data and online orders" },
];

const text = z.string().min(1, "Required");
const count = z.number({ error: "Enter a number" }).min(0);

export const questions: Record<string, QuestionDef[]> = {
  business: [
    { name: "businessName", label: "Business name", type: "text", schema: text, default: "Willow Bakery" },
    { name: "ownerName", label: "Owner", type: "text", schema: text, default: "Maya Torres" },
    { name: "city", label: "City", type: "text", schema: text, default: "Austin, Texas", wide: true },
    { name: "yearsOpen", label: "Years open", type: "number", schema: count, default: 4 },
    { name: "employees", label: "Employees", type: "number", schema: count, default: 6 },
    { name: "revenue", label: "Annual revenue ($)", type: "number", schema: count, default: 420000, wide: true },
  ],
  operations: [
    { name: "cafeSeating", label: "Café seating", description: "Customers eat or drink on site", type: "switch", schema: z.boolean(), default: true, wide: true },
    { name: "delivery", label: "Delivery", description: "You or your staff deliver orders", type: "switch", schema: z.boolean(), default: true, wide: true },
    { name: "events", label: "Events & catering", description: "Weddings, parties, corporate orders", type: "switch", schema: z.boolean(), default: true, wide: true },
    { name: "equipmentValue", label: "Equipment value ($)", description: "Ovens, mixers, display cases, fridges", type: "number", schema: count, default: 85000, wide: true },
    { name: "premises", label: "Your premises", type: "radio", schema: text, default: "lease", wide: true,
      options: [{ value: "own", label: "We own it" }, { value: "lease", label: "We lease it" }] },
  ],
  plan: [
    { name: "plan", label: "Choose a plan", type: "radio", schema: z.string().min(1, "Pick a plan"), default: "", wide: true,
      options: plans.map((p) => ({ value: p.id, label: p.name, description: p.tagline, meta: `$${p.price}`, features: p.coverages })) },
    { name: "addOns", label: "Add-ons", description: "Optional extras, billed monthly", type: "checkboxes", schema: z.array(z.string()), default: [], wide: true,
      options: addOns.map((a) => ({ value: a.id, label: a.name, description: a.description, meta: `+$${a.price}/mo` })) },
  ],
  quote: [{ name: "annual", label: "Pay annually", description: "Save 10% when you pay for the year upfront", type: "switch", schema: z.boolean(), default: false, wide: true }],
  checkout: [
    { name: "email", label: "Email", type: "email", schema: z.email(), default: "maya@willowbakery.com", wide: true },
    { name: "cardNumber", label: "Card number", description: "Demo only: any 16 digits", type: "text", schema: z.string().regex(/^\d{16}$/, "Enter 16 digits"), default: "" },
    { name: "startDate", label: "Cover starts", type: "date", schema: text, default: "" },
    { name: "terms", label: "I accept the policy terms and conditions", type: "checkbox", schema: z.literal(true, "Required"), default: false, wide: true },
  ],
};
