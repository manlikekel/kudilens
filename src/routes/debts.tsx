import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CreditCard, Info, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Disclaimer, Num } from "@/components/kudi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useFinance } from "@/lib/useFinance";
import { debtFreePlan, formatMoney, getRates, missingCurrencies } from "@/lib/finance";
import { monitorDebt } from "@/lib/finance/debtmonitor";

export const Route = createFileRoute("/debts")({
  head: () => ({ meta: [
    { title: "Debt monitoring — KudiLens" },
    { name: "description", content: "Monitor balances, monthly payments, interest and estimated debt-free dates in one place." },
    { property: "og:title", content: "Debt monitoring — KudiLens" },
    { property: "og:description", content: "Follow every debt and understand your repayment plan." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <AppShell><DebtMonitoring /></AppShell>,
});

function DebtMonitoring() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useFinance(user?.id);
  if (isLoading) return <p className="text-muted-foreground">Loading your debts…</p>;
  if (error) return <div role="alert" className="panel p-6"><p>Could not load your debts.</p><Button onClick={() => refetch()} className="mt-3">Try again</Button></div>;
  if (!data) return null;
  const base = data.profile?.base_currency ?? "NGN";
  const open = data.debts.filter((d) => Number(d.balance) > 0);
  const missing = missingCurrencies(open.map((d) => d.currency), base, getRates(data));
  const plan = debtFreePlan(data);
  const money = (n: number, currency = base) => formatMoney(n, currency, { compact: false });
  const date = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });

  return <div className="space-y-6">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0"><p className="mb-1 text-xs font-medium uppercase tracking-widest text-primary">Your repayment picture</p>
        <h1 className="text-3xl font-semibold">Debt monitoring</h1>
        <p className="mt-2 text-sm text-muted-foreground">See what you owe, what it costs, and your path to being debt-free.</p>
      </div>
      <Button asChild variant="outline"><Link to="/records" search={{ tab: "debts" }}><Plus className="size-4" /><span className="hidden sm:inline">Manage debts</span><span className="sm:hidden">Manage</span></Link></Button>
    </div>

    {!data.debts.length ? <div className="panel flex flex-col items-center gap-3 p-10 text-center">
      <CreditCard className="size-10 text-primary" /><h2 className="text-xl font-semibold">All your debts, in one place</h2>
      <p className="max-w-md text-sm text-muted-foreground">Add a loan, credit card or family debt to monitor its balance, monthly payment and estimated payoff.</p>
      <Button asChild><Link to="/records" search={{ tab: "debts" }}>Add your first debt <ArrowRight className="size-4" /></Link></Button>
    </div> : <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total outstanding · {base}</p><p className="numeric mt-2 text-2xl font-semibold">{money(plan.totalDebt)}</p><p className="mt-2 text-xs text-muted-foreground">{open.length} active {open.length === 1 ? "debt" : "debts"}{missing.length > 0 ? " · Partial total: missing exchange rates" : ""}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Monthly payments · {base}</p><p className="numeric mt-2 text-2xl font-semibold">{money(plan.monthlyPayment)}</p><p className="mt-2 text-xs text-muted-foreground">Your recorded minimum payments</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Estimated debt-free date</p><p className="mt-2 text-2xl font-semibold">{!open.length ? "Debt-free" : missing.length ? "Rate needed" : plan.debtFreeDate ? date(plan.debtFreeDate) : "Review payments"}</p><p className="mt-2 text-xs text-muted-foreground">{open.length ? "Highest-interest debt first, payments rolled over" : "No outstanding balances"}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Estimated future interest · {base}</p><p className="numeric mt-2 text-2xl font-semibold">{missing.length || plan.months === null ? "Not available" : money(plan.totalInterest)}</p><p className="mt-2 text-xs text-muted-foreground">Until all debts are cleared</p></div>
      </div>

      <div className="panel space-y-4 p-5 sm:p-6">
        <div><h2 className="text-lg font-semibold">Your debts</h2><p className="text-sm text-muted-foreground">Balances stay in each debt’s own currency. Estimates are not bank statements.</p></div>
        {data.debts.map((debt) => {
          const m = monitorDebt(debt);
          return <article key={debt.id} className="rounded-xl border border-border/70 p-4 sm:p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="min-w-0"><h3 className="break-words font-semibold">{debt.name}</h3><p className="text-xs text-muted-foreground">{debt.kind} · {debt.currency}</p></div>
              <Badge variant="outline" className={m.status === "On track" || m.status === "Paid off" ? "border-primary/30 bg-primary/10 text-primary" : "border-warning/30 bg-warning/10 text-warning"}>{m.status}</Badge>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div><dt className="text-xs text-muted-foreground">Balance owed</dt><dd className="numeric mt-1 font-semibold">{money(m.balance, debt.currency)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Monthly payment</dt><dd className="numeric mt-1 font-semibold">{money(m.minimum, debt.currency)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Interest rate / year</dt><dd className="numeric mt-1 font-semibold">{Number(debt.interest_rate) || 0}%</dd></div>
              <div><dt className="text-xs text-muted-foreground">Estimated payoff</dt><dd className="mt-1 font-semibold">{m.status === "Paid off" ? "Cleared" : m.months === null ? "Not within 50 years" : `${m.months} months`}</dd></div>
            </dl>
            {m.status === "Payment needed" && <p className="mt-3 text-sm text-warning">Add a monthly payment to see a realistic payoff estimate.</p>}
            {m.status === "Not reducing" && <p className="mt-3 text-sm text-warning">Your payment does not exceed the estimated monthly interest of {money(m.monthlyInterest, debt.currency)}. The balance will not shrink at this rate.</p>}
            {m.status === "On track" && <p className="mt-3 text-xs text-muted-foreground">Based on this debt’s payment alone, with a fixed rate and no new borrowing.</p>}
            {debt.notes && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{debt.notes}</p>}
          </article>;
        })}
      </div>
    </>}

    <div className="panel space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Info className="size-4 text-primary" />Keep your monitoring accurate</h2>
      <p className="text-sm text-muted-foreground">Use the + button → Paid a debt to record a repayment and lower the selected debt’s balance. Use Manage debts to add loans or update balances, rates and monthly payments from your lender’s statement.</p>
      <p className="text-xs text-muted-foreground">KudiLens does not automatically add your lender’s interest or fees to saved balances. Update them when you receive a statement. No due dates or overdue status are assumed.</p>
      <Num formula="Combined payoff converts balances and payments at today’s exchange rates, adds interest each month, pays all minimums, and rolls freed payments onto the highest-interest debt. Rates, payments and FX are held fixed; no new borrowing or fees are included.">How the debt-free estimate works</Num>
      <div><Button asChild variant="outline" size="sm"><Link to="/plan">Compare repayment strategies <ArrowRight className="size-4" /></Link></Button></div>
    </div>
    <Disclaimer />
  </div>;
}