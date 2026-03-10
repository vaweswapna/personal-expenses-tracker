"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import DashboardHeader from "@/app/components/DashboardHeader";
import {
  addInvestment,
  updateInvestment,
  getInvestments,
  getInvestmentPayments,
  recordInvestmentPayment,
  deleteInvestment,
  isMonthInSchedule,
} from "@/lib/investments";
import InvestmentCard from "@/app/components/InvestmentCard";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DURATION_OPTIONS = Array.from({ length: 24 }, (_, i) => i + 1); // 1 to 24 months

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 25 }, (_, i) => currentYear - 4 + i); // 4 past, 20 future

function loadInvestmentsAndPayments(userId, setInvestments, setPayments) {
  if (!userId) return;
  getInvestments(userId).then(setInvestments);
  getInvestmentPayments(userId).then(setPayments);
}

export default function InvestmentsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [investments, setInvestments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [startYear, setStartYear] = useState(currentYear);
  const [startMonth, setStartMonth] = useState(new Date().getMonth());
  const [durationMonths, setDurationMonths] = useState(9);
  const [loading, setLoading] = useState(false);
  const [payingFor, setPayingFor] = useState(null);
  const [editingInvestment, setEditingInvestment] = useState(null);

  const refresh = useCallback(() => {
    if (user?.uid) loadInvestmentsAndPayments(user.uid, setInvestments, setPayments);
  }, [user?.uid]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/");
  }, [authLoading, user, router]);

  const now = new Date();
  const currentY = now.getFullYear();
  const currentM = now.getMonth();

  // Reminders: investments that have a due payment this month and not yet paid
  const reminders = investments.filter((inv) => {
    if (!isMonthInSchedule(currentY, currentM, inv.startYear, inv.startMonth, inv.durationMonths))
      return false;
    const paid = payments.some(
      (p) => p.investmentId === inv.id && p.year === currentY && p.month === currentM
    );
    return !paid;
  });

  async function handleAddInvestment(e) {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return;
    setLoading(true);
    try {
      await addInvestment({
        userId: user.uid,
        name: name.trim(),
        amount: num,
        startYear: Number(startYear),
        startMonth: Number(startMonth),
        durationMonths: Number(durationMonths),
        note: note.trim(),
      });
      setName("");
      setAmount("");
      setNote("");
      refresh();
    } finally {
      setLoading(false);
    }
  }

  function startEdit(inv) {
    setEditingInvestment({ ...inv });
  }

  async function handleUpdateInvestment(e) {
    e.preventDefault();
    if (!editingInvestment) return;
    const num = parseFloat(editingInvestment.amount);
    if (!editingInvestment.name?.trim() || !Number.isFinite(num) || num <= 0) return;
    setLoading(true);
    try {
      await updateInvestment(editingInvestment.id, {
        name: editingInvestment.name.trim(),
        amount: num,
        startYear: Number(editingInvestment.startYear),
        startMonth: Number(editingInvestment.startMonth),
        durationMonths: Number(editingInvestment.durationMonths),
        note: (editingInvestment.note || "").trim(),
      });
      setEditingInvestment(null);
      refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleRecordPayment(investmentId, year, month, amountPaid) {
    if (!user?.uid || !investmentId || amountPaid <= 0) return;
    setLoading(true);
    try {
      await recordInvestmentPayment({
        userId: user.uid,
        investmentId,
        year,
        month,
        amount: amountPaid,
      });
      setPayingFor(null);
      refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(invId) {
    if (!confirm("Delete this investment? This will not delete payment history.")) return;
    setLoading(true);
    try {
      await deleteInvestment(invId);
      refresh();
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || !user) {
    return (
      <div className="page-wrap auth-loading">
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <DashboardHeader
        title="Investments"
        subtitle="Track schemes and monthly payments"
        showDashboardLink
        showHandCashLink
      />

      <div className="investments-page">
        <div className="investments-main">
          {/* Add investment form */}
          <form onSubmit={handleAddInvestment} className="expense-form investment-form">
          <h3 className="form-title">Add investment (scheme)</h3>
          <label>
            <span className="label-text">Name / Purpose</span>
            <input
              type="text"
              placeholder="e.g. SIP, RD, Insurance"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label>
            <span className="label-text">Amount (per month)</span>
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
          <div className="form-row">
            <label>
              <span className="label-text">Start year</span>
              <select value={startYear} onChange={(e) => setStartYear(Number(e.target.value))}>
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="label-text">Start month</span>
              <select value={startMonth} onChange={(e) => setStartMonth(Number(e.target.value))}>
                {MONTH_NAMES.map((m, i) => (
                  <option key={i} value={i}>{m}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <span className="label-text">Duration (months)</span>
            <select
              value={durationMonths}
              onChange={(e) => setDurationMonths(Number(e.target.value))}
            >
              {DURATION_OPTIONS.map((d) => (
                <option key={d} value={d}>{d} month{d !== 1 ? "s" : ""}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="label-text">Note (optional)</span>
            <input
              type="text"
              placeholder="e.g. Bank RD, maturity Jan 2027"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-income" disabled={loading}>
            {loading ? "Adding…" : "Add investment"}
          </button>
        </form>

          {/* Edit investment form */}
          {editingInvestment && (
            <form onSubmit={handleUpdateInvestment} className="expense-form investment-form investment-edit-form">
              <h3 className="form-title">Edit investment</h3>
              <label>
                <span className="label-text">Name / Purpose</span>
                <input
                  type="text"
                  placeholder="e.g. SIP, RD, Insurance"
                  value={editingInvestment.name}
                  onChange={(e) => setEditingInvestment((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </label>
              <label>
                <span className="label-text">Amount (per month)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={editingInvestment.amount}
                  onChange={(e) => setEditingInvestment((p) => ({ ...p, amount: e.target.value }))}
                  required
                />
              </label>
              <div className="form-row">
                <label>
                  <span className="label-text">Start year</span>
                  <select
                    value={editingInvestment.startYear}
                    onChange={(e) => setEditingInvestment((p) => ({ ...p, startYear: Number(e.target.value) }))}
                  >
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="label-text">Start month</span>
                  <select
                    value={editingInvestment.startMonth}
                    onChange={(e) => setEditingInvestment((p) => ({ ...p, startMonth: Number(e.target.value) }))}
                  >
                    {MONTH_NAMES.map((m, i) => (
                      <option key={i} value={i}>{m}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                <span className="label-text">Duration (months)</span>
                <select
                  value={editingInvestment.durationMonths}
                  onChange={(e) => setEditingInvestment((p) => ({ ...p, durationMonths: Number(e.target.value) }))}
                >
                  {DURATION_OPTIONS.map((d) => (
                    <option key={d} value={d}>{d} month{d !== 1 ? "s" : ""}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="label-text">Note (optional)</span>
                <input
                  type="text"
                  placeholder="e.g. Bank RD, maturity Jan 2027"
                  value={editingInvestment.note || ""}
                  onChange={(e) => setEditingInvestment((p) => ({ ...p, note: e.target.value }))}
                />
              </label>
              <div className="investment-edit-actions">
                <button type="submit" className="btn btn-income" disabled={loading}>
                  {loading ? "Saving…" : "Save changes"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setEditingInvestment(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* All investments — card with checkboxes */}
          <section className="investment-list-section">
          <h3 className="section-title">Your investments</h3>
          {investments.length === 0 ? (
            <p className="muted">No investments yet. Add one above.</p>
          ) : (
            <ul className="investment-list investment-list-cards">
              {investments.map((inv) => {
                const paidForThis = payments.filter((p) => p.investmentId === inv.id);
                return (
                  <li key={inv.id} className="investment-list-item">
                    <InvestmentCard
                      investment={inv}
                      paidPayments={paidForThis}
                      userId={user.uid}
                      onSaved={refresh}
                    />
                    <div className="investment-card-actions">
                      <button
                        type="button"
                        className="btn-edit-investment"
                        onClick={() => startEdit(inv)}
                        disabled={loading}
                        title="Edit investment"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-delete-investment btn-delete-investment-card"
                        onClick={() => handleDelete(inv.id)}
                        disabled={loading}
                        title="Delete investment"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          </section>
        </div>

        {/* Due this month — beside investments */}
        <aside className="investments-sidebar">
          <section className={`investment-reminders ${reminders.length > 0 ? "investment-reminders--alert" : ""}`}>
            <h3 className="section-title">Due this month — pay now</h3>
            {reminders.length > 0 ? (
              <>
                <p className="muted small">
                  You have {reminders.length} payment{reminders.length !== 1 ? "s" : ""} due for{" "}
                  {MONTH_NAMES[currentM]} {currentY}.
                </p>
                <ul className="reminder-list">
                  {reminders.map((inv) => (
                    <li key={inv.id} className="reminder-item">
                      <div className="reminder-info">
                        <strong>{inv.name}</strong>
                        <span className="muted">₹{inv.amount?.toLocaleString()} due</span>
                      </div>
                      {payingFor?.investmentId === inv.id &&
                      payingFor?.year === currentY &&
                      payingFor?.month === currentM ? (
                        <RecordPaymentForm
                          amount={inv.amount}
                          onSave={(amt) => handleRecordPayment(inv.id, currentY, currentM, amt)}
                          onCancel={() => setPayingFor(null)}
                          loading={loading}
                        />
                      ) : (
                        <button
                          type="button"
                          className="btn btn-income btn-small"
                          onClick={() => setPayingFor({ investmentId: inv.id, year: currentY, month: currentM })}
                        >
                          Mark paid
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted small">No payments due for {MONTH_NAMES[currentM]} {currentY}.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function RecordPaymentForm({ amount, onSave, onCancel, loading }) {
  const [value, setValue] = useState(String(amount ?? ""));
  const num = parseFloat(value);

  return (
    <div className="record-payment-form">
      <input
        type="number"
        step="0.01"
        min="0"
        placeholder="Amount paid"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="record-payment-input"
      />
      <button
        type="button"
        className="btn btn-income btn-small"
        disabled={loading || !Number.isFinite(num) || num <= 0}
        onClick={() => onSave(num)}
      >
        Save
      </button>
      <button type="button" className="btn btn-ghost btn-small" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
