"use client";

import { useState, useCallback, useEffect } from "react";
import { initAnalytics } from "@/lib/firebase";
import AddIncome from "./AddIncome";
import AddExpense from "./AddExpense";
import TransactionList from "./TransactionList";
import CategorySummary from "./CategorySummary";
import MonthlyReport from "./MonthlyReport";
import YearlySummary from "./YearlySummary";
import BankBalance from "./BankBalance";
import DashboardHeader from "./DashboardHeader";

const current = new Date();

export default function ExpenseDashboard() {
  const [refresh, setRefresh] = useState(0);
  const refreshList = useCallback(() => setRefresh((n) => n + 1), []);
  const [reportMonth, setReportMonth] = useState(current.getMonth());
  const [reportYear, setReportYear] = useState(current.getFullYear());

  useEffect(() => {
    initAnalytics();
  }, []);

  return (
    <div className="expense-dashboard">
      <DashboardHeader
        title="Personal Expense Tracker"
        subtitle="Track daily income and expenses"
        showInvestmentsLink
        showHandCashLink
      />

      <div className="forms-row forms-row-boxes forms-row-with-balance">
        <div className="form-box form-box-income">
          <AddIncome onSuccess={refreshList} />
        </div>
        <div className="form-box form-box-expense">
          <AddExpense onSuccess={refreshList} />
        </div>
        <div className="form-box form-box-balance">
          <BankBalance refresh={refresh} />
        </div>
      </div>

      <MonthlyReport
        refresh={refresh}
        year={reportYear}
        month={reportMonth}
        onYearChange={setReportYear}
        onMonthChange={setReportMonth}
      />

      <YearlySummary refresh={refresh} />

      <CategorySummary
        refresh={refresh}
        year={reportYear}
        month={reportMonth}
      />

      <TransactionList
        refresh={refresh}
        onRefresh={refreshList}
        year={reportYear}
        month={reportMonth}
      />
    </div>
  );
}
