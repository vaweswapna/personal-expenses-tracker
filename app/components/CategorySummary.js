"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { getTransactions } from "@/lib/transactions";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatAmount(n) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(n);
}

export default function CategorySummary({ refresh, year, month }) {
  const { user } = useAuth();
  const [byCategory, setByCategory] = useState({ income: {}, expense: {} });
  const [totals, setTotals] = useState({ income: 0, expense: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setByCategory({ income: {}, expense: {} });
      setTotals({ income: 0, expense: 0 });
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getTransactions(user.uid).then((data) => {
      if (cancelled) return;
      const filter = (t) => {
        if (!t.date) return false;
        const d = new Date(t.date);
        const y = year ?? d.getFullYear();
        const m = month ?? d.getMonth();
        return d.getFullYear() === y && d.getMonth() === m;
      };
      const filtered = typeof year === "number" && typeof month === "number"
        ? data.filter(filter)
        : data;

      const income = {};
      const expense = {};
      let sumIncome = 0;
      let sumExpense = 0;

      filtered.forEach((t) => {
        const cat = t.category || "Other";
        if (t.type === "income") {
          income[cat] = (income[cat] || 0) + t.amount;
          sumIncome += t.amount;
        } else {
          expense[cat] = (expense[cat] || 0) + t.amount;
          sumExpense += t.amount;
        }
      });

      setByCategory({ income, expense });
      setTotals({ income: sumIncome, expense: sumExpense });
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [refresh, year, month, user?.uid]);

  const periodLabel =
    typeof year === "number" && typeof month === "number"
      ? ` (${MONTHS[month].slice(0, 3)} ${year})`
      : "";

  if (loading) {
    return (
      <section className="category-summary">
        <h3 className="section-title">Category Tracking{periodLabel}</h3>
        <p className="muted">Loading…</p>
      </section>
    );
  }

  const incomeCats = Object.entries(byCategory.income).sort((a, b) => b[1] - a[1]);
  const expenseCats = Object.entries(byCategory.expense).sort((a, b) => b[1] - a[1]);

  return (
    <section className="category-summary">
      <h3 className="section-title">Category Tracking{periodLabel}</h3>
      <div className="category-grid">
        <div className="category-block">
          <h4 className="category-block-title income">Income by category</h4>
          {incomeCats.length === 0 ? (
            <p className="muted small">No income in this period</p>
          ) : (
            <ul className="category-list">
              {incomeCats.map(([cat, amt]) => (
                <li key={cat} className="category-row">
                  <span>{cat}</span>
                  <span className="amount-income">{formatAmount(amt)}</span>
                </li>
              ))}
            </ul>
          )}
          {totals.income > 0 && (
            <p className="category-total income">Total: {formatAmount(totals.income)}</p>
          )}
        </div>
        <div className="category-block">
          <h4 className="category-block-title expense">Expenses by category</h4>
          {expenseCats.length === 0 ? (
            <p className="muted small">No expenses in this period</p>
          ) : (
            <ul className="category-list">
              {expenseCats.map(([cat, amt]) => (
                <li key={cat} className="category-row">
                  <span>{cat}</span>
                  <span className="amount-expense">{formatAmount(amt)}</span>
                </li>
              ))}
            </ul>
          )}
          {totals.expense > 0 && (
            <p className="category-total expense">Total: {formatAmount(totals.expense)}</p>
          )}
        </div>
      </div>
    </section>
  );
}
