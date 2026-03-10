"use client";

import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";

export default function DashboardHeader({
  title = "Personal Expense Tracker",
  subtitle = "Track daily income and expenses",
  showDashboardLink = false,
  showInvestmentsLink = false,
  showHandCashLink = false,
}) {
  const { signOut, user } = useAuth();

  return (
    <header className="dashboard-header">
      <div className="dashboard-header-inner">
        <div>
          <h1 className="app-title">{title}</h1>
          {subtitle && <p className="app-subtitle">{subtitle}</p>}
        </div>
        <div className="dashboard-header-actions">
          {showDashboardLink && (
            <Link href="/" className="btn-nav">
              Dashboard
            </Link>
          )}
          {showInvestmentsLink && (
            <Link href="/investments" className="btn-nav">
              Investments
            </Link>
          )}
          {showHandCashLink && (
            <Link href="/hand-cash" className="btn-nav">
              Hand cash
            </Link>
          )}
          {user?.email && <span className="signed-in-email">{user.email}</span>}
          <button type="button" onClick={() => signOut()} className="btn-sign-out">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
