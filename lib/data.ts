import { z } from "zod";

export type Values = Record<string, unknown>;
export type Option = { value: string; label: string; description?: string; meta?: string };
export type QuestionDef = {
  name: string;
  label: string;
  type: "text" | "email" | "number" | "date" | "checkbox" | "radio" | "checkboxes";
  schema: z.ZodType;
  default: unknown;
  description?: string;
  note?: string;
  options?: Option[];
  wide?: boolean;
  format?: "gbp";
  placeholder?: string;
  autoComplete?: string;
  min?: string;
  showIf?: (v: Values) => boolean;
};

/** Fictional "today" and the fixed checkout data from the brief. */
export const TODAY = "2026-12-07";
export const fixtures = {
  policyRef: "DEMO-WB-001",
  coverStart: "2026-12-07",
  coverEnd: "2027-12-06",
  payments: 12,
  liabilityLimit: 1_000_000,
  equipmentExcess: 250,
  exclusion: "Stock spoilage",
};

const required = (message: string) => z.string().trim().min(1, message);
export const employeesSchema = z
  .number({ error: "Enter the number of employees" })
  .int("Enter a whole number, like 4")
  .min(0, "The number of employees can't be negative");

export const questions: Record<string, QuestionDef[]> = {
  activity: [
    { name: "activity", label: "Business activity", type: "radio", schema: required("Choose what your business does"), default: "", wide: true,
      options: [
        { value: "retail-bakery", label: "Retail bakery", description: "Selling bread, cakes and pastries to customers" },
        { value: "cafe", label: "Café or coffee shop", description: "Food and drink served on site" },
        { value: "wholesale-bakery", label: "Wholesale bakery", description: "Supplying shops, cafés and restaurants" },
        { value: "other", label: "Something else" },
      ] },
  ],
  business: [
    { name: "businessName", label: "Business name", type: "text", schema: required("Enter your business name"), default: "", autoComplete: "organization", wide: true },
    { name: "address", label: "Business address", type: "text", schema: required("Enter your business address"), default: "", placeholder: "Street, town, postcode", autoComplete: "street-address", wide: true },
    { name: "contactName", label: "Your name", type: "text", schema: required("Enter your name"), default: "", autoComplete: "name" },
    { name: "email", label: "Email", type: "email", schema: z.email("Enter an email address, like name@example.com"), default: "", autoComplete: "email", description: "We'll send your quote and documents here." },
    { name: "tradingSince", label: "Trading since", type: "number", default: null, placeholder: "2023", description: "The year you started trading.",
      schema: z.number({ error: "Enter the year you started trading" }).int("Enter a year, like 2023").min(1900, "Enter a year after 1900").max(2026, "Enter this year or earlier") },
    { name: "turnover", label: "Annual turnover", type: "number", format: "gbp", default: null, description: "Your total sales for a typical year.",
      schema: z.number({ error: "Enter your annual turnover" }).min(0, "Turnover can't be negative") },
  ],
  premises: [
    { name: "premises", label: "Premises", type: "radio", schema: required("Choose your premises"), default: "", wide: true,
      options: [
        { value: "leased-shop", label: "One leased shop", description: "Equipment kept on site" },
        { value: "owned-shop", label: "One owned shop", description: "Equipment kept on site" },
        { value: "multiple", label: "More than one site" },
        { value: "home", label: "Home-based" },
      ] },
    { name: "employees", label: "Number of employees", type: "number", schema: employeesSchema, default: null, wide: true,
      description: "Include part-time staff. Don't count yourself." },
    { name: "claims", label: "Insurance claims in the last 5 years", type: "radio", schema: required("Tell us about previous claims"), default: "", wide: true,
      options: [{ value: "none", label: "None" }, { value: "some", label: "One or more" }] },
  ],
  cover: [
    { name: "cover", label: "Cover", type: "checkboxes", default: [], wide: true,
      schema: z.array(z.string()).min(1, "Choose at least one type of cover"),
      note: `Equipment claims have a £${fixtures.equipmentExcess} excess: you pay the first £${fixtures.equipmentExcess} of each claim. Stock spoilage, such as food lost when a fridge fails, isn't covered.`,
      options: [
        { value: "public-liability", label: "Public liability", meta: "Up to £1,000,000",
          description: "Pays if a customer or member of the public is hurt, or their property is damaged, because of your business. For example, a slip on a wet floor." },
        { value: "equipment", label: "Business equipment", meta: "You choose the amount",
          description: "Repairs or replaces your ovens, mixers, fridges and tills if they're damaged or stolen." },
      ] },
    { name: "equipmentAmount", label: "Equipment cover amount", type: "number", format: "gbp", default: null,
      description: "Roughly what it would cost to replace all your equipment.",
      schema: z.number({ error: "Enter how much equipment cover you need" }).min(1000, "Enter at least £1,000"),
      showIf: (v) => (v.cover as string[] | undefined)?.includes("equipment") ?? false },
    { name: "startDate", label: "Cover start date", type: "date", default: TODAY, min: TODAY,
      schema: required("Choose a start date").refine((d) => d >= TODAY, "Choose today or a later date") },
  ],
  pay: [
    { name: "cardName", label: "Name on card", type: "text", schema: required("Enter the name on the card"), default: "", autoComplete: "off", wide: true },
    { name: "cardNumber", label: "Card number", type: "text", default: "", autoComplete: "off", placeholder: "4242 4242 4242 4242", wide: true,
      schema: z.string().refine((v) => /^\d{16}$/.test(v.replace(/\s/g, "")), "Enter the 16-digit test card number") },
    { name: "expiry", label: "Expiry", type: "text", default: "", autoComplete: "off", placeholder: "MM/YY",
      schema: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Enter the expiry as MM/YY") },
    { name: "cvc", label: "Security code", type: "text", default: "", autoComplete: "off", placeholder: "123",
      schema: z.string().regex(/^\d{3}$/, "Enter the 3-digit code") },
  ],
};

export const quotingSteps = ["activity", "business", "premises", "cover"] as const;
export const quotingQuestions = quotingSteps.flatMap((s) => questions[s]);

/** The supplied scenario, for the demo "fill" control. Employees starts at 2, as the brief asks. */
export const willowAnswers: Values = {
  activity: "retail-bakery", businessName: "Willow Bakery", address: "24 Willow Lane, Bristol, BS1 4QA",
  contactName: "Alex Morgan", email: "alex@willowbakery.example", tradingSince: 2023, turnover: 180000,
  premises: "leased-shop", employees: 2, claims: "none", cover: ["public-liability", "equipment"],
  equipmentAmount: 15000, startDate: TODAY,
};
export const testCard = { cardName: "Alex Morgan", cardNumber: "4242 4242 4242 4242", expiry: "12/30", cvc: "123" };
export const declineCard = "4000 0000 0000 0002";

export const gbp = (n: number, pence = false) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: pence ? 2 : 0, maximumFractionDigits: pence ? 2 : 0 }).format(n);
export const longDate = (iso: string) =>
  new Date(`${iso}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function display(q: QuestionDef, v: unknown): string {
  if (v == null || v === "" || (Array.isArray(v) && v.length === 0)) return "Not answered";
  if (q.options) return [v].flat().map((x) => q.options!.find((o) => o.value === x)?.label ?? String(x)).join(", ");
  if (q.format === "gbp") return gbp(v as number);
  if (q.type === "date") return longDate(v as string);
  return String(v);
}
