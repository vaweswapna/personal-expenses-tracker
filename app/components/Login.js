"use client";

import { useState } from "react";
import { useAuth } from "@/app/context/AuthContext";

export default function Login() {
  const { signUpWithEmail, signInWithEmail, authError } = useAuth();
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleEmailSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    if (mode === "signup" && password !== confirmPassword) {
      return;
    }
    setLoading(true);
    try {
      const ok =
        mode === "signup"
          ? await signUpWithEmail(email, password)
          : await signInWithEmail(email, password);
      if (ok) {
        setEmail("");
        setPassword("");
        setConfirmPassword("");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h2 className="login-title">
          {mode === "signin" ? "Sign in" : "Create account"}
        </h2>
        <p className="login-subtitle">Use your email and password.</p>

        {authError && (
          <div className="login-error" role="alert">
            {authError}
          </div>
        )}

        <form onSubmit={handleEmailSubmit} className="login-form">
          <label>
            <span className="label-text">Email</span>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="login-input"
              autoComplete="email"
              required
            />
          </label>
          <label>
            <span className="label-text">Password</span>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="login-input"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={6}
              required
            />
          </label>
          {mode === "signup" && (
            <label>
              <span className="label-text">Confirm password</span>
              <input
                type="password"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="login-input"
                minLength={6}
                required
              />
            </label>
          )}
          <button type="submit" className="btn btn-email" disabled={loading}>
            {loading
              ? "Please wait…"
              : mode === "signin"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>

        <button
          type="button"
          className="toggle-mode"
          onClick={() =>
            setMode((m) => (m === "signin" ? "signup" : "signin"))
          }
        >
          {mode === "signin"
            ? "Don't have an account? Create one"
            : "Already have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}

