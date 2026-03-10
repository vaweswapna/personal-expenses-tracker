"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { getTransactions } from "@/lib/transactions";

function formatAmount(n) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

export default function YearlySummary({ refresh }) {
  const { user } = useAuth();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [summary, setSummary] = useState({ income: 0, expense: 0, savings: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setSummary({ income: 0, expense: 0, savings: 0 });
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getTransactions(user.uid).then((data) => {
      if (cancelled) return;
      const forYear = data.filter((t) => {
        if (!t.date) return false;
        const d = new Date(t.date);
        return d.getFullYear() === year;
      });
      let income = 0;
      let expense = 0;
      forYear.forEach((t) => {
        if (t.type === "income") income += t.amount;
        else expense += t.amount;
      });
      setSummary({
        income,
        expense,
        savings: income - expense,
      });
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [refresh, year, user?.uid]);

  const years = [currentYear];
  for (let y = currentYear - 1; y >= currentYear - 10; y--) years.push(y);
  for (let y = currentYear + 1; y <= currentYear + 20; y++) years.push(y);

  return (
    <section className="yearly-summary yearly-summary-notification" aria-label="Year income and expenses">
      <div className="yearly-summary-header">
        <span className="yearly-summary-badge">Year summary</span>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="yearly-summary-select"
          aria-label="Select year"
        >
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <p className="yearly-summary-loading muted">Loading…</p>
      ) : (
        <div className="yearly-summary-card">
          <div className="yearly-summary-row">
            <span className="yearly-summary-label">Income</span>
            <span className="yearly-summary-value yearly-summary-income">
              {formatAmount(summary.income)}
            </span>
          </div>
          <div className="yearly-summary-row">
            <span className="yearly-summary-label">Expenses</span>
            <span className="yearly-summary-value yearly-summary-expense">
              {formatAmount(summary.expense)}
            </span>
          </div>
          <div className="yearly-summary-row yearly-summary-savings-row">
            <span className="yearly-summary-label">Savings</span>
            <span
              className={`yearly-summary-value ${
                summary.savings >= 0 ? "yearly-summary-positive" : "yearly-summary-negative"
              }`}
            >
              {formatAmount(summary.savings)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
