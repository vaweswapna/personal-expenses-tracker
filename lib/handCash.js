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

const HAND_CASH = "handCash";

/**
 * Add a hand cash / savings entry.
 * @param {Object} params
 * @param {string} params.userId
 * @param {number} params.amount
 * @param {string} [params.note] - Optional note
 */
export async function addHandCash({ userId, amount, note = "" }) {
  if (!db) throw new Error("Firebase not configured.");
  if (!userId) throw new Error("User must be signed in.");
  const col = collection(db, HAND_CASH);
  await addDoc(col, {
    userId,
    amount: Number(amount),
    note: (note || "").trim(),
    createdAt: serverTimestamp(),
  });
}

/**
 * Get all hand cash entries for a user.
 * Returns list of { id, amount, note, createdAt }.
 */
export async function getHandCashEntries(userId) {
  if (!db || !userId) return [];
  const col = collection(db, HAND_CASH);
  const q = query(col, where("userId", "==", userId));
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      amount: data.amount ?? 0,
      note: data.note ?? "",
      createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null,
    };
  });
  list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return list;
}

/**
 * Update a hand cash entry.
 * @param {string} entryId
 * @param {Object} updates - amount, note
 */
export async function updateHandCashEntry(entryId, { amount, note }) {
  if (!db) throw new Error("Firebase not configured.");
  if (!entryId) throw new Error("Entry ID required.");
  const ref = doc(db, HAND_CASH, entryId);
  const data = {};
  if (amount !== undefined) data.amount = Number(amount);
  if (note !== undefined) data.note = String(note).trim();
  if (Object.keys(data).length === 0) return;
  await updateDoc(ref, data);
}

/**
 * Delete a hand cash entry.
 */
export async function deleteHandCashEntry(entryId) {
  if (!db || !entryId) return;
  await deleteDoc(doc(db, HAND_CASH, entryId));
}
