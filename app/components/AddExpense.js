"use client";

import { useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { addExpense, EXPENSE_CATEGORIES } from "@/lib/transactions";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const current = new Date();
const currentYear = current.getFullYear();
const YEAR_OPTIONS = Array.from({ length: 25 }, (_, i) => currentYear - 4 + i); // 4 past, 20 future

export default function AddExpense({ onSuccess }) {
  const { user } = useAuth();
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [month, setMonth] = useState(current.getMonth());
  const [year, setYear] = useState(currentYear);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num <= 0) return;
    setLoading(true);
    try {
      await addExpense({
        userId: user.uid,
        amount: num,
        category,
        description,
        year,
        month,
      });
      setAmount("");
      setDescription("");
      onSuccess?.();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="expense-form">
      <h3 className="form-title">Add Expense</h3>
      <div className="form-row">
        <label>
          <span className="label-text">Amount</span>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>
        <label>
          <span className="label-text">Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label>
          <span className="label-text">Month</span>
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => (
              <option key={i} value={i}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label-text">Year</span>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span className="label-text">Description (optional)</span>
        <input
          type="text"
          placeholder="e.g. Groceries"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <button type="submit" className="btn btn-expense" disabled={loading}>
        {loading ? "Adding…" : "Add Expense"}
      </button>
    </form>
  );
}
