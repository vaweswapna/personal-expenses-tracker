"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  RecaptchaVerifier,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

const AuthContext = createContext({
  user: null,
  loading: true,
  signOut: () => {},
  signUpWithEmail: async () => {},
  signInWithEmail: async () => {},
  sendPhoneCode: async () => {},
  confirmPhoneCode: async () => {},
  authError: null,
  phoneError: null,
  recaptchaReady: false,
});

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [phoneError, setPhoneError] = useState(null);
  const [recaptchaReady, setRecaptchaReady] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState(null);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const signUpWithEmail = useCallback(async (email, password) => {
    if (!auth) {
      setAuthError("Firebase is not configured.");
      return false;
    }
    setAuthError(null);
    setPhoneError(null);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      setAuthError(err.code === "auth/email-already-in-use" ? "This email is already registered. Sign in instead." : err.message);
      return false;
    }
  }, []);

  const signInWithEmail = useCallback(async (email, password) => {
    if (!auth) {
      setAuthError("Firebase is not configured.");
      return false;
    }
    setAuthError(null);
    setPhoneError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      const msg = err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found"
        ? "Invalid email or password."
        : err.message;
      setAuthError(msg);
      return false;
    }
  }, []);

  const sendPhoneCode = useCallback(async (phoneNumber) => {
    if (!auth) {
      setPhoneError("Firebase is not configured.");
      return null;
    }
    setPhoneError(null);
    const container = document.getElementById("recaptcha-container");
    if (!container) {
      setPhoneError("Recaptcha container not found.");
      return null;
    }
    try {
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch (_) {}
        window.recaptchaVerifier = null;
      }
      // Use a fresh div each time so Firebase never holds a reference to a cleared node
      while (container.firstChild) container.removeChild(container.firstChild);
      const recaptchaDiv = document.createElement("div");
      container.appendChild(recaptchaDiv);
      const verifier = new RecaptchaVerifier(
        auth,
        recaptchaDiv,
        {
          size: "invisible",
          callback: () => {},
          "expired-callback": () => {},
        }
      );
      window.recaptchaVerifier = verifier;
      const result = await signInWithPhoneNumber(auth, phoneNumber, verifier);
      setConfirmationResult(result);
      setRecaptchaReady(true);
      return result;
    } catch (err) {
      let message = err.message || "Failed to send code.";
      if (err.code === "auth/operation-not-allowed") {
        const projectId = auth?.app?.options?.projectId || "your project";
        message =
          "Phone sign-in not allowed. Enable Phone in Firebase Console and link billing (Blaze plan). Or use Email sign-in (free).";
      }
      if (err.code === "auth/billing-not-enabled") {
        message =
          "Phone/SMS requires a paid plan. Use Email sign-in below — it's free and works without billing.";
      }
      setPhoneError(message);
      setConfirmationResult(null);
      return null;
    }
  }, []);

  const confirmPhoneCode = useCallback(async (code) => {
    if (!confirmationResult) {
      setPhoneError("Send the code first.");
      return false;
    }
    setPhoneError(null);
    try {
      await confirmationResult.confirm(code);
      setConfirmationResult(null);
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch (_) {}
        window.recaptchaVerifier = null;
      }
      return true;
    } catch (err) {
      setPhoneError(err.message || "Invalid or expired code.");
      return false;
    }
  }, [confirmationResult]);

  const signOut = useCallback(async () => {
    if (auth) await firebaseSignOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signOut,
        signUpWithEmail,
        signInWithEmail,
        sendPhoneCode,
        confirmPhoneCode,
        authError,
        phoneError,
        recaptchaReady,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
