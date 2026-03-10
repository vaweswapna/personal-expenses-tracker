"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import DashboardHeader from "@/app/components/DashboardHeader";
import HandCash from "@/app/components/HandCash";

export default function HandCashPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [refresh, setRefresh] = useState(0);

  const refreshList = useCallback(() => setRefresh((k) => k + 1), []);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/");
  }, [authLoading, user, router]);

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
        title="Hand cash"
        subtitle="Track your cash on hand — separate from savings and investments"
        showDashboardLink
        showInvestmentsLink
      />

      <div className="hand-cash-page">
        <HandCash refresh={refresh} onRefresh={refreshList} />
      </div>
    </div>
  );
}
