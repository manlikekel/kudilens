import { describe, expect, it } from "vitest";
import type { Debt } from "./core";
import { monitorDebt } from "./debtmonitor";

const debt: Debt = { id: "d", name: "Loan", kind: "personal loan", balance: 1200,
  currency: "USD", interest_rate: 12, minimum_payment: 100, notes: null };

describe("debt monitoring", () => {
  it("shows paid-off debts with no remaining months", () => {
    expect(monitorDebt({ ...debt, balance: 0 })).toMatchObject({ status: "Paid off", months: 0 });
  });
  it("flags debts with no recorded monthly payment", () => {
    expect(monitorDebt({ ...debt, minimum_payment: 0 })).toMatchObject({ status: "Payment needed", months: null });
  });
  it("flags payments that do not cover monthly interest", () => {
    expect(monitorDebt({ ...debt, minimum_payment: 12 })).toMatchObject({ status: "Not reducing", monthlyInterest: 12, months: null });
    expect(monitorDebt({ ...debt, minimum_payment: 10 }).status).toBe("Not reducing");
  });
  it("projects payoff in the debt's own currency", () => {
    expect(monitorDebt({ ...debt, interest_rate: 0 })).toMatchObject({ status: "On track", months: 12, monthlyInterest: 0 });
    expect(monitorDebt(debt).monthlyInterest).toBe(12);
  });
});