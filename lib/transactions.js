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
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const TRANSACTIONS = "transactions";

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investment",
  "Gift",
  "Other Income",
];

export const EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Utilities",
  "Shopping",
  "Health",
  "Entertainment",
  "Rent",
  "Education",
  "Other",
];

/**
 * Add income. Optional year/month set which month the income is recorded for (default: current month).
 */
export async function addIncome({
  userId,
  amount,
  category,
  description = "",
  year,
  month,
}) {
  if (!db) throw new Error("Firebase not configured. Add env vars from env.local.example.");
  if (!userId) throw new Error("User must be signed in to add income.");
  const col = collection(db, TRANSACTIONS);
  const date =
    year != null && month != null
      ? Timestamp.fromDate(new Date(Number(year), Number(month), 1))
      : serverTimestamp();
  await addDoc(col, {
    userId,
    type: "income",
    amount: Number(amount),
    category: category || INCOME_CATEGORIES[0],
    description: description.trim(),
    date,
  });
}

/**
 * Add expense. Optional year/month set which month the expense is recorded for (default: current month).
 */
export async function addExpense({
  userId,
  amount,
  category,
  description = "",
  year,
  month,
}) {
  if (!db) throw new Error("Firebase not configured. Add env vars from env.local.example.");
  if (!userId) throw new Error("User must be signed in to add expense.");
  const col = collection(db, TRANSACTIONS);
  const date =
    year != null && month != null
      ? Timestamp.fromDate(new Date(Number(year), Number(month), 1))
      : serverTimestamp();
  await addDoc(col, {
    userId,
    type: "expense",
    amount: Number(amount),
    category: category || EXPENSE_CATEGORIES[0],
    description: description.trim(),
    date,
  });
}

export async function getTransactions(userId) {
  if (!db) return [];
  if (!userId) return [];
  const col = collection(db, TRANSACTIONS);
  const q = query(col, where("userId", "==", userId));
  const snap = await getDocs(q);
  const list = snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    date: doc.data().date?.toDate?.()?.toISOString?.() ?? null,
  }));
  list.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return list;
}

/**
 * Update a transaction. Optional year/month move the transaction to that month.
 */
export async function updateTransaction(
  transactionId,
  { amount, category, description, year, month }
) {
  if (!db) throw new Error("Firebase not configured.");
  if (!transactionId) throw new Error("Transaction ID required.");
  const ref = doc(db, TRANSACTIONS, transactionId);
  const updates = {};
  if (amount != null) updates.amount = Number(amount);
  if (category != null) updates.category = category;
  if (description != null) updates.description = String(description).trim();
  if (year != null && month != null)
    updates.date = Timestamp.fromDate(new Date(Number(year), Number(month), 1));
  if (Object.keys(updates).length === 0) return;
  await updateDoc(ref, updates);
}

export async function deleteTransaction(transactionId) {
  if (!db) throw new Error("Firebase not configured.");
  if (!transactionId) throw new Error("Transaction ID required.");
  const ref = doc(db, TRANSACTIONS, transactionId);
  await deleteDoc(ref);
}

export async function getTransactionsByMonth(userId, year, month) {
  const all = await getTransactions(userId);
  return all.filter((t) => {
    if (!t.date) return false;
    const d = new Date(t.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
}
