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

export default function MonthlyReport({
  refresh,
  year: controlledYear,
  month: controlledMonth,
  onYearChange,
  onMonthChange,
}) {
  const { user } = useAuth();
  const current = new Date();
  const [internalYear, setInternalYear] = useState(current.getFullYear());
  const [internalMonth, setInternalMonth] = useState(current.getMonth());
  const year = controlledYear ?? internalYear;
  const month = controlledMonth ?? internalMonth;
  const setYear = onYearChange ?? setInternalYear;
  const setMonth = onMonthChange ?? setInternalMonth;
  const [report, setReport] = useState({ income: 0, expense: 0, balance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setReport({ income: 0, expense: 0, balance: 0 });
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getTransactions(user.uid).then((data) => {
      if (cancelled) return;
      const filtered = data.filter((t) => {
        if (!t.date) return false;
        const d = new Date(t.date);
        return d.getFullYear() === year && d.getMonth() === month;
      });
      let income = 0;
      let expense = 0;
      filtered.forEach((t) => {
        if (t.type === "income") income += t.amount;
        else expense += t.amount;
      });
      setReport({
        income,
        expense,
        balance: income - expense,
      });
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [refresh, year, month, user?.uid]);

  const cY = current.getFullYear();
  const years = [cY];
  for (let y = cY - 1; y >= cY - 10; y--) years.push(y);
  for (let y = cY + 1; y <= cY + 20; y++) years.push(y);

  return (
    <section className="monthly-report">
      <h3 className="section-title">
        Monthly Report — {MONTHS[month]} {year}
      </h3>
      <p className="monthly-report-subtitle">Shows only this month&apos;s income and expenses.</p>
      <div className="report-controls">
        <label>
          <span className="label-text">Month</span>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label-text">Year</span>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="report-cards">
          <div className="report-card income">
            <span className="report-label">Total Income ({MONTHS[month].slice(0, 3)} {year})</span>
            <span className="report-value">{formatAmount(report.income)}</span>
          </div>
          <div className="report-card expense">
            <span className="report-label">Total Expenses ({MONTHS[month].slice(0, 3)} {year})</span>
            <span className="report-value">{formatAmount(report.expense)}</span>
          </div>
          <div className={`report-card balance ${report.balance >= 0 ? "positive" : "negative"}`}>
            <span className="report-label">Balance ({MONTHS[month].slice(0, 3)} {year})</span>
            <span className="report-value">{formatAmount(report.balance)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
