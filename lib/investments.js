import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const INVESTMENTS = "investments";
const INVESTMENT_PAYMENTS = "investmentPayments";

/**
 * Add a new investment (scheme).
 * @param {Object} params
 * @param {string} params.userId
 * @param {string} params.name - Purpose/name of the investment
 * @param {number} params.amount - Amount to pay per period (e.g. per month)
 * @param {number} params.startYear
 * @param {number} params.startMonth - 0–11 (Jan=0)
 * @param {number} params.durationMonths - e.g. 9 for 9 months
 * @param {string} [params.note] - Optional note
 */
export async function addInvestment({
  userId,
  name,
  amount,
  startYear,
  startMonth,
  durationMonths,
  note = "",
}) {
  if (!db) throw new Error("Firebase not configured.");
  if (!userId) throw new Error("User must be signed in.");
  const col = collection(db, INVESTMENTS);
  await addDoc(col, {
    userId,
    name: (name || "").trim(),
    amount: Number(amount),
    startYear: Number(startYear),
    startMonth: Number(startMonth),
    durationMonths: Number(durationMonths),
    note: (note || "").trim(),
    createdAt: serverTimestamp(),
  });
}

/**
 * Update an existing investment.
 * @param {string} investmentId
 * @param {Object} updates - name, amount, startYear, startMonth, durationMonths, note
 */
export async function updateInvestment(investmentId, updates) {
  if (!db) throw new Error("Firebase not configured.");
  if (!investmentId) throw new Error("Investment ID required.");
  const ref = doc(db, INVESTMENTS, investmentId);
  const data = {};
  if (updates.name !== undefined) data.name = String(updates.name).trim();
  if (updates.amount !== undefined) data.amount = Number(updates.amount);
  if (updates.startYear !== undefined) data.startYear = Number(updates.startYear);
  if (updates.startMonth !== undefined) data.startMonth = Number(updates.startMonth);
  if (updates.durationMonths !== undefined) data.durationMonths = Number(updates.durationMonths);
  if (updates.note !== undefined) data.note = String(updates.note).trim();
  if (Object.keys(data).length === 0) return;
  await updateDoc(ref, data);
}

/**
 * Get all investments for a user.
 */
export async function getInvestments(userId) {
  if (!db || !userId) return [];
  const col = collection(db, INVESTMENTS);
  const q = query(col, where("userId", "==", userId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Delete an investment.
 */
export async function deleteInvestment(investmentId) {
  if (!db || !investmentId) return;
  await deleteDoc(doc(db, INVESTMENTS, investmentId));
}

/**
 * Record a payment for an investment for a given year/month.
 * @param {Object} params
 * @param {string} params.userId
 * @param {string} params.investmentId
 * @param {number} params.year
 * @param {number} params.month - 0–11
 * @param {number} params.amount - amount paid
 */
export async function recordInvestmentPayment({
  userId,
  investmentId,
  year,
  month,
  amount,
}) {
  if (!db) throw new Error("Firebase not configured.");
  if (!userId || !investmentId) throw new Error("Missing userId or investmentId.");
  const col = collection(db, INVESTMENT_PAYMENTS);
  await addDoc(col, {
    userId,
    investmentId,
    year: Number(year),
    month: Number(month),
    amount: Number(amount),
    date: serverTimestamp(),
  });
}

/**
 * Get all payments for a user (optionally filtered by investmentId).
 * Returns list of { id, investmentId, year, month, amount, date }.
 */
export async function getInvestmentPayments(userId, investmentId = null) {
  if (!db || !userId) return [];
  const col = collection(db, INVESTMENT_PAYMENTS);
  let q = query(col, where("userId", "==", userId));
  if (investmentId) {
    q = query(q, where("investmentId", "==", investmentId));
  }
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      ...data,
      date: data.date?.toDate?.()?.toISOString?.() ?? null,
    };
  });
}

/**
 * Check if user has already paid for a given investment in a given year/month.
 * Returns the payment record if found, else null.
 */
export async function getPaymentForMonth(userId, investmentId, year, month) {
  const payments = await getInvestmentPayments(userId, investmentId);
  return payments.find((p) => p.year === year && p.month === month) || null;
}

/**
 * Get list of (year, month) that fall within an investment's duration.
 * startMonth is 0–11.
 */
export function getScheduleMonths(startYear, startMonth, durationMonths) {
  const months = [];
  let y = startYear;
  let m = startMonth;
  for (let i = 0; i < durationMonths; i++) {
    months.push({ year: y, month: m });
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
  }
  return months;
}

/**
 * Is (year, month) within the investment's active period?
 */
export function isMonthInSchedule(year, month, startYear, startMonth, durationMonths) {
  const schedule = getScheduleMonths(startYear, startMonth, durationMonths);
  return schedule.some((s) => s.year === year && s.month === month);
}
