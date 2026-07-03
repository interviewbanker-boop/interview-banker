"use client";

import Link from "next/link";

const invoices = [
  { id: "INV-2026-001", date: "2026-06-28", amount: "€29.99", status: "paid", plan: "Pro" },
  { id: "INV-2026-002", date: "2026-05-28", amount: "€29.99", status: "paid", plan: "Pro" },
  { id: "INV-2026-003", date: "2026-04-28", amount: "€29.99", status: "paid", plan: "Pro" },
];
const transactions = [
  { id: "TXN-001", date: "2026-06-28", amount: "€29.99", method: "Visa **** 4242", status: "completed" },
  { id: "TXN-002", date: "2026-05-28", amount: "€29.99", method: "Visa **** 4242", status: "completed" },
];

export default function BillingPage() {
  return (
    <div className="max-w-3xl space-y-8">
      <div><h1 className="text-2xl font-bold text-foreground">Billing & Payments</h1><p className="text-sm text-muted-foreground mt-1">Manage your subscription, invoices, and payment methods</p></div>
      <section className="bg-white border border-border rounded-2xl p-6">
        <div className="flex items-center justify-between"><div><div className="text-xs text-muted-foreground mb-1">Current Plan</div><div className="text-xl font-bold">Pro · €29.99/month</div><div className="text-sm text-muted-foreground mt-1">Next billing: July 28, 2026</div></div><Link href="/app/subscription" className="text-sm bg-gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-90">Manage Plan</Link></div>
      </section>
      <section className="bg-white border border-border rounded-2xl p-6">
        <h2 className="font-semibold mb-4">Payment Method</h2>
        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl"><div className="flex items-center gap-3"><span className="text-2xl">💳</span><div><div className="text-sm font-medium">Visa **** 4242</div><div className="text-xs text-muted-foreground">Expires 12/2028</div></div></div><button className="text-sm text-primary font-medium hover:underline">Update</button></div>
      </section>
      <section className="bg-white border border-border rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-border"><h2 className="font-semibold">Invoice History</h2></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted/30">{["Invoice #","Date","Amount","Plan","Status"].map(h=><th key={h} className="text-left p-3 text-xs font-semibold text-muted-foreground">{h}</th>)}</tr></thead><tbody>{invoices.map(inv=><tr key={inv.id} className="border-t border-border hover:bg-muted/10"><td className="p-3 text-xs font-mono font-medium">{inv.id}</td><td className="p-3 text-xs text-muted-foreground">{inv.date}</td><td className="p-3 text-sm font-medium">{inv.amount}</td><td className="p-3 text-xs">{inv.plan}</td><td className="p-3"><span className="text-[10px] bg-green-50 text-green-600 px-2 py-0.5 rounded-full font-medium">Paid</span></td></tr>)}</tbody></table></div>
      </section>
      <section className="bg-white border border-border rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-border"><h2 className="font-semibold">Transaction History</h2></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted/30">{["Transaction ID","Date","Amount","Method","Status"].map(h=><th key={h} className="text-left p-3 text-xs font-semibold text-muted-foreground">{h}</th>)}</tr></thead><tbody>{transactions.map(txn=><tr key={txn.id} className="border-t border-border hover:bg-muted/10"><td className="p-3 text-xs font-mono">{txn.id}</td><td className="p-3 text-xs text-muted-foreground">{txn.date}</td><td className="p-3 text-sm font-medium">{txn.amount}</td><td className="p-3 text-xs text-muted-foreground">{txn.method}</td><td className="p-3"><span className="text-[10px] bg-green-50 text-green-600 px-2 py-0.5 rounded-full font-medium">Completed</span></td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
