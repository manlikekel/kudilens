import type { Debt } from "./core";
import { simulatePayoff } from "./debt";
import { roundMoney } from "./money";

/** Individual payoff assumes only this debt's recorded payment, with no rollover or extra. */
export function monitorDebt(debt: Debt) {
  const balance = Math.max(0, Number(debt.balance) || 0);
  const minimum = Math.max(0, Number(debt.minimum_payment) || 0);
  const rate = Math.max(0, Number(debt.interest_rate) || 0);
  const monthlyInterest = balance * rate / 100 / 12;
  const status = balance === 0 ? "Paid off" : minimum === 0 ? "Payment needed"
    : minimum <= monthlyInterest ? "Not reducing" : "On track";
  const payoff = simulatePayoff([{ id: debt.id, name: debt.name, balance, rate, minimum }], "avalanche");
  return {
    balance,
    minimum,
    monthlyInterest: roundMoney(monthlyInterest),
    status,
    months: payoff.finished ? payoff.months : null,
  };
}