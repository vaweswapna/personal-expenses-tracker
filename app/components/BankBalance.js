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

export default function BankBalance({ refresh }) {
  const { user } = useAuth();
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setBalance(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getTransactions(user.uid).then((data) => {
      if (cancelled) return;
      let income = 0;
      let expense = 0;
      data.forEach((t) => {
        if (t.type === "income") income += t.amount || 0;
        else expense += t.amount || 0;
      });
      setBalance(income - expense);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [refresh, user?.uid]);

  if (loading) {
    return (
      <div className="bank-balance bank-balance-loading" aria-label="Bank balance">
        <span className="bank-balance-label">Balance</span>
        <span className="bank-balance-value">…</span>
      </div>
    );
  }

  const value = balance ?? 0;
  const isNegative = value < 0;

  return (
    <div
      className={`bank-balance ${isNegative ? "bank-balance-negative" : "bank-balance-positive"}`}
      aria-label="Bank balance"
    >
      <span className="bank-balance-label">Balance</span>
      <span className="bank-balance-value">{formatAmount(value)}</span>
    </div>
  );
}
