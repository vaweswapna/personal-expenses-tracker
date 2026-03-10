"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import {
  addHandCash,
  getHandCashEntries,
  updateHandCashEntry,
  deleteHandCashEntry,
} from "@/lib/handCash";

function formatAmount(n) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(n);
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function HandCash({ refresh, onRefresh }) {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ amount: "", note: "" });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!user?.uid) {
      setEntries([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getHandCashEntries(user.uid)
      .then((data) => {
        if (!cancelled) setEntries(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [refresh, user?.uid]);

  const total = entries.reduce((sum, e) => sum + (e.amount || 0), 0);

  async function handleAdd(e) {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num < 0) return;
    setAddLoading(true);
    try {
      await addHandCash({ userId: user.uid, amount: num, note: note.trim() });
      setAmount("");
      setNote("");
      onRefresh?.();
    } finally {
      setAddLoading(false);
    }
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setEditForm({
      amount: String(entry.amount ?? ""),
      note: entry.note ?? "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm({ amount: "", note: "" });
  }

  async function handleSaveEdit() {
    if (!editingId) return;
    const num = parseFloat(editForm.amount);
    if (!Number.isFinite(num) || num < 0) return;
    setSaving(true);
    try {
      await updateHandCashEntry(editingId, {
        amount: num,
        note: editForm.note.trim(),
      });
      setEditingId(null);
      setEditForm({ amount: "", note: "" });
      onRefresh?.();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry) {
    if (!confirm(`Delete this entry: ${formatAmount(entry.amount)}?`)) return;
    setDeletingId(entry.id);
    try {
      await deleteHandCashEntry(entry.id);
      onRefresh?.();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="hand-cash-section">
      <h3 className="section-title">Hand cash / Savings</h3>
      <p className="hand-cash-subtitle muted small">
        Track how much cash you have. Add entries with amount and optional note.
      </p>

      <div className="hand-cash-total">
        Total: <strong>{formatAmount(total)}</strong>
      </div>

      <form onSubmit={handleAdd} className="hand-cash-form">
        <div className="hand-cash-form-row">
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
            <span className="label-text">Note (optional)</span>
            <input
              type="text"
              placeholder="e.g. Wallet, Home"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>
        <button type="submit" className="btn btn-income" disabled={addLoading}>
          {addLoading ? "Adding…" : "Add"}
        </button>
      </form>

      {loading ? (
        <p className="muted small">Loading…</p>
      ) : entries.length === 0 ? (
        <p className="muted small">No entries yet. Add one above.</p>
      ) : (
        <ul className="hand-cash-list">
          {entries.map((entry) => (
            <li key={entry.id} className="hand-cash-item">
              {editingId === entry.id ? (
                <div className="hand-cash-edit">
                  <label>
                    <span className="label-text">Amount</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editForm.amount}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, amount: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span className="label-text">Note (optional)</span>
                    <input
                      type="text"
                      value={editForm.note}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, note: e.target.value }))
                      }
                    />
                  </label>
                  <div className="hand-cash-edit-actions">
                    <button
                      type="button"
                      className="btn-edit-cancel"
                      onClick={cancelEdit}
                    >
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
                  <div className="hand-cash-item-main">
                    <span className="hand-cash-amount">
                      {formatAmount(entry.amount)}
                    </span>
                    <span className="hand-cash-date">
                      {formatDate(entry.createdAt)}
                    </span>
                  </div>
                  {entry.note ? (
                    <p className="hand-cash-note">{entry.note}</p>
                  ) : null}
                  <div className="hand-cash-item-actions">
                    <button
                      type="button"
                      className="btn-transaction-edit"
                      onClick={() => startEdit(entry)}
                      title="Edit"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-transaction-delete"
                      onClick={() => handleDelete(entry)}
                      disabled={deletingId === entry.id}
                      title="Delete"
                    >
                      {deletingId === entry.id ? "…" : "Delete"}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
