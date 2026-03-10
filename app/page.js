"use client";

import { useAuth } from "./context/AuthContext";
import ExpenseDashboard from "./components/ExpenseDashboard";
import Login from "./components/Login";


export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-wrap auth-loading">
        <p>Loading…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page-wrap">
        <Login />
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <ExpenseDashboard />
    </div>
  );
}
