"use client";

import { useState, useMemo } from "react";
import { recordInvestmentPayment, getScheduleMonths } from "@/lib/investments";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export default function InvestmentCard({ investment, paidPayments, userId, onSaved }) {
  const months = useMemo(
    () => getScheduleMonths(
      investment.startYear,
      investment.startMonth,
      investment.durationMonths
    ),
    [investment.startYear, investment.startMonth, investment.durationMonths]
  );

  const paidKeys = useMemo(() => {
    const set = new Set();
    (paidPayments || []).forEach((p) => set.add(`${p.year}-${p.month}`));
    return set;
  }, [paidPayments]);

  const [pendingChecks, setPendingChecks] = useState({});

  const [saving, setSaving] = useState(false);

  const toggleMonth = (year, month) => {
    const key = `${year}-${month}`;
    if (paidKeys.has(key)) return;
    setPendingChecks((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const paidCount = months.filter((m) => paidKeys.has(`${m.year}-${m.month}`)).length;
  const totalMonths = months.length;
  const progressPct = totalMonths ? Math.round((paidCount / totalMonths) * 100) : 0;

  const hasNewChecks = useMemo(() => {
    return Object.keys(pendingChecks).some((key) => pendingChecks[key]);
  }, [pendingChecks]);

  const savePayments = async () => {
    if (!hasNewChecks || !userId) return;
    setSaving(true);
    try {
      for (const key in pendingChecks) {
        if (pendingChecks[key]) {
          const [year, month] = key.split("-").map(Number);
          await recordInvestmentPayment({
            userId,
            investmentId: investment.id,
            year,
            month,
            amount: investment.amount,
          });
        }
      }
      setPendingChecks({});
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="investment-card-v2">
      <div className="investment-card-v2-header">
        <h3 className="investment-card-v2-title">{investment.name}</h3>
        <p className="investment-card-v2-amount">
          ₹{investment.amount?.toLocaleString()} per month
        </p>
        {investment.note ? (
          <p className="investment-card-v2-note">{investment.note}</p>
        ) : null}
      </div>

      <div className="investment-card-v2-progress">
        <div className="investment-card-v2-progress-label">
          Progress: <strong>{paidCount}/{totalMonths} months</strong>
        </div>
        <div className="investment-card-v2-progress-bar" role="progressbar" aria-valuenow={paidCount} aria-valuemin={0} aria-valuemax={totalMonths}>
          <div
            className="investment-card-v2-progress-fill"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="investment-card-v2-months">
        {months.map((m) => {
          const key = `${m.year}-${m.month}`;
          const isPaid = paidKeys.has(key);
          const checked = Boolean(isPaid || pendingChecks[key]);
          return (
            <label
              key={key}
              className={`investment-card-v2-month ${isPaid ? "paid" : ""}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={isPaid}
                onChange={() => toggleMonth(m.year, m.month)}
                className="investment-card-v2-checkbox"
              />
              <span>{MONTH_NAMES[m.month]} {m.year}</span>
            </label>
          );
        })}
      </div>

      {hasNewChecks && (
        <button
          type="button"
          onClick={savePayments}
          disabled={saving}
          className="btn btn-income investment-card-v2-save"
        >
          {saving ? "Saving…" : "Save Payments"}
        </button>
      )}
    </div>
  );
}
