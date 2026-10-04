// src/utils/transactions.js
import { Timestamp } from 'firebase/firestore';

// Handle Firestore Timestamp, JS Date, ISO string, null -> Date | null
export const toDate = (t) => {
  if (!t) return null;

  // Firestore Timestamp
  if (t.seconds !== undefined && t.nanoseconds !== undefined) {
    return new Date(t.seconds * 1000 + t.nanoseconds / 1000000);
  }

  // JS Date
  if (t instanceof Date) {
    return t;
  }

  // ISO string
  if (typeof t === 'string') {
    const date = new Date(t);
    return isNaN(date.getTime()) ? null : date;
  }

  return null;
};

// Sort transactions newest first, with null dates last
export const sortTransactions = (list) => {
  return [...list].sort((a, b) => {
    const dateA = toDate(a.createdAt);
    const dateB = toDate(b.createdAt);

    // Null dates go last
    if (!dateA && !dateB) return 0;
    if (!dateA) return 1;
    if (!dateB) return -1;

    // Newest first
    return dateB - dateA;
  });
};

// Format time as HH:MM
export const formatTime = (t) => {
  const date = toDate(t);
  if (!date) return '';

  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Format date label: "Today", "Yesterday", or "DD MMM"
export const formatDateLabel = (t) => {
  const date = toDate(t);
  if (!date) return '';

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return 'Today';
  if (isYesterday) return 'Yesterday';

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  }).toUpperCase();
};