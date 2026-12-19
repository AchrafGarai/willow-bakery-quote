import { TODAY } from "./data";

/** The only two rating responses the brief supplies. No formula, no invented rates. */
export const RATES: Record<number, number> = { 2: 65, 4: 82 };

export type Quote = { id: string; employees: number; monthly: number; key: string };
export type Receipt = { id: string; amount: number; paidOn: string; last4: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Simulated rating service. `key` fingerprints the answers the price was based on. */
export async function rateQuote(employees: number, key: string, fail: boolean): Promise<Quote> {
  await wait(1800);
  if (fail) throw new Error("unavailable");
  const monthly = RATES[employees];
  if (!monthly) throw new Error("unrated");
  return { id: `Q-${employees}-${Date.now().toString(36)}`, employees, monthly, key };
}

/** Simulated card payment. The decline test card, or a forced failure, is refused. */
export async function takePayment(amount: number, cardNumber: string, fail: boolean): Promise<Receipt> {
  await wait(2000);
  const digits = cardNumber.replace(/\s/g, "");
  if (fail || digits === "4000000000000002") throw new Error("declined");
  return { id: "RCPT-DEMO-0001", amount, paidOn: TODAY, last4: digits.slice(-4) };
}
