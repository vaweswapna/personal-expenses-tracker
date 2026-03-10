"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import {
  getTransactions,
  updateTransaction,
  deleteTransaction,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} from "@/lib/transactions";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const current = new Date();
const currentYear = current.getFullYear();
const YEAR_OPTIONS = Array.from({ length: 25 }, (_, i) => currentYear - 4 + i); // 4 past, 20 future

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatAmount(n) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(n);
}

export default function TransactionList({ refresh, onRefresh, year, month }) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    amount: "",
    category: "",
    description: "",
    month: current.getMonth(),
    year: currentYear,
  });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [viewMode, setViewMode] = useState("month");

  useEffect(() => {
    if (!user?.uid) {
      setTransactions([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getTransactions(user.uid)
      .then((data) => {
        if (!cancelled) setTransactions(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [refresh, user?.uid]);

  function startEdit(t) {
    setEditingId(t.id);
    const d = t.date ? new Date(t.date) : new Date();
    setEditForm({
      amount: String(t.amount ?? ""),
      category: t.category ?? "",
      description: t.description ?? "",
      month: d.getMonth(),
      year: d.getFullYear(),
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm({
      amount: "",
      category: "",
      description: "",
      month: current.getMonth(),
      year: currentYear,
    });
  }

  async function handleSaveEdit() {
    if (!editingId) return;
    const amount = parseFloat(editForm.amount);
    if (!Number.isFinite(amount) || amount < 0) return;
    setSaving(true);
    try {
      await updateTransaction(editingId, {
        amount,
        category: editForm.category,
        description: editForm.description,
        year: editForm.year,
        month: editForm.month,
      });
      setEditingId(null);
      setEditForm({
        amount: "",
        category: "",
        description: "",
        month: current.getMonth(),
        year: currentYear,
      });
      onRefresh?.();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(t) {
    if (!confirm(`Delete this ${t.type}: ${t.category} — ${formatAmount(t.amount)}?`)) return;
    setDeletingId(t.id);
    try {
      await deleteTransaction(t.id);
      onRefresh?.();
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <section className="transaction-list">
        <h3 className="section-title">Recent Transactions</h3>
        <p className="muted">Loading…</p>
      </section>
    );
  }

  const categories = (t) => (t.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);

  const filtered =
    typeof year === "number"
      ? transactions.filter((t) => {
          if (!t.date) return false;
          const d = new Date(t.date);
          if (viewMode === "year") return d.getFullYear() === year;
          return typeof month === "number" && d.getFullYear() === year && d.getMonth() === month;
        })
      : transactions;

  function getDateKey(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function getMonthKey(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  const byDate = {};
  filtered.forEach((t) => {
    const key = getDateKey(t.date);
    if (!key) return;
    if (!byDate[key]) byDate[key] = [];
    byDate[key].push(t);
  });
  const dateKeys = Object.keys(byDate).sort((a, b) => b.localeCompare(a));

  const byMonthThenDate = {};
  if (viewMode === "year") {
    filtered.forEach((t) => {
      const monthKey = getMonthKey(t.date);
      if (!monthKey) return;
      if (!byMonthThenDate[monthKey]) byMonthThenDate[monthKey] = {};
      const dk = getDateKey(t.date);
      if (!byMonthThenDate[monthKey][dk]) byMonthThenDate[monthKey][dk] = [];
      byMonthThenDate[monthKey][dk].push(t);
    });
  }

  const periodLabel =
    viewMode === "year" && typeof year === "number"
      ? ` (${year})`
      : typeof year === "number" && typeof month === "number"
        ? ` (${MONTHS[month].slice(0, 3)} ${year})`
        : "";

  if (transactions.length === 0) {
    return (
      <section className="transaction-list">
        <h3 className="section-title">Recent Transactions{periodLabel}</h3>
        <p className="muted">No transactions yet. Add income or expenses above.</p>
      </section>
    );
  }

  if (filtered.length === 0) {
    return (
      <section className="transaction-list">
        <h3 className="section-title">Recent Transactions{periodLabel}</h3>
        <div className="transaction-list-filter">
          <span className="label-text">View:</span>
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="transaction-list-view-select"
            aria-label="Filter by month or year"
          >
            <option value="month">This month</option>
            <option value="year">This year</option>
          </select>
        </div>
        <p className="muted">No transactions for this {viewMode === "year" ? "year" : "month"}.</p>
      </section>
    );
  }

  const renderTransaction = (t) => (
    <li key={t.id} className={`transaction-item transaction-${t.type}`}>
      {editingId === t.id ? (
        <div className="transaction-edit">
          <label>
            <span className="label-text">Amount</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={editForm.amount}
              onChange={(e) => setEditForm((f) => ({ ...f, amount: e.target.value }))}
            />
          </label>
          <label>
            <span className="label-text">Category</span>
            <select
              value={editForm.category}
              onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
            >
              {categories(t).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="label-text">Description</span>
            <input
              type="text"
              value={editForm.description}
              onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
            />
          </label>
          <div className="transaction-edit-row">
            <label>
              <span className="label-text">Month</span>
              <select
                value={editForm.month}
                onChange={(e) => setEditForm((f) => ({ ...f, month: Number(e.target.value) }))}
              >
                {MONTHS.map((m, i) => (
                  <option key={i} value={i}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="label-text">Year</span>
              <select
                value={editForm.year}
                onChange={(e) => setEditForm((f) => ({ ...f, year: Number(e.target.value) }))}
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="transaction-edit-actions">
            <button type="button" className="btn-edit-cancel" onClick={cancelEdit}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-edit-save"
              onClick={handleSaveEdit}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="transaction-left">
            <span className="transaction-category">{t.category}</span>
            <span className={`transaction-amount amount-${t.type}`}>
              {t.type === "income" ? "+" : "−"}
              {formatAmount(t.amount)}
            </span>
          </div>
          <div className="transaction-center">
            <span className="transaction-date">{formatDate(t.date)}</span>
          </div>
          <div className="transaction-actions">
            <button
              type="button"
              className="btn-transaction-edit"
              onClick={() => startEdit(t)}
              title="Edit"
            >
              Edit
            </button>
            <button
              type="button"
              className="btn-transaction-delete"
              onClick={() => handleDelete(t)}
              disabled={deletingId === t.id}
              title="Delete"
            >
              {deletingId === t.id ? "…" : "Delete"}
            </button>
          </div>
          {t.description ? (
            <p className="transaction-desc">{t.description}</p>
          ) : null}
        </>
      )}
    </li>
  );

  function formatDateGroup(dateKey) {
    const [y, m, d] = dateKey.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (viewMode === "year" && typeof year === "number") {
    const monthKeys = Object.keys(byMonthThenDate).sort((a, b) => b.localeCompare(a));
    return (
      <section className="transaction-list">
        <h3 className="section-title">Recent Transactions{periodLabel}</h3>
        <div className="transaction-list-filter">
          <span className="label-text">View:</span>
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="transaction-list-view-select"
            aria-label="Filter by month or year"
          >
            <option value="month">This month</option>
            <option value="year">This year</option>
          </select>
        </div>
        <div className="transaction-list-by-date">
          {monthKeys.map((monthKey) => {
            const [y, m] = monthKey.split("-").map(Number);
            const monthLabelStr = `${MONTHS[m - 1]} ${y}`;
            const dayGroups = Object.keys(byMonthThenDate[monthKey]).sort((a, b) => b.localeCompare(a));
            return (
              <div key={monthKey} className="transaction-date-group">
                <h4 className="transaction-date-group-title">{monthLabelStr}</h4>
                {dayGroups.map((dateKey) => (
                  <div key={dateKey} className="transaction-date-subgroup">
                    <div className="transaction-date-heading">{formatDateGroup(dateKey)}</div>
                    <ul className="transaction-ul">
                      {byMonthThenDate[monthKey][dateKey].map((t) => renderTransaction(t))}
                    </ul>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="transaction-list">
      <h3 className="section-title">Recent Transactions{periodLabel}</h3>
      <div className="transaction-list-filter">
        <span className="label-text">View:</span>
        <select
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value)}
          className="transaction-list-view-select"
          aria-label="Filter by month or year"
        >
          <option value="month">This month</option>
          <option value="year">This year</option>
        </select>
      </div>
      <div className="transaction-list-by-date">
        {dateKeys.map((dateKey) => (
          <div key={dateKey} className="transaction-date-group">
            <div className="transaction-date-heading">{formatDateGroup(dateKey)}</div>
            <ul className="transaction-ul">
              {byDate[dateKey].map((t) => renderTransaction(t))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
