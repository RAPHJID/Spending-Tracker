import { db } from "../db/database";

import {
  getToday,
  isValidDate,
  getPreviousDay,
  getCurrentTimestamp,
} from "../utils/dates";

// ========================================
// DAILY CHECK-IN
// ========================================

export async function confirmDay(date = getToday()) {
  if (!isValidDate(date) || date > getToday()) {
    throw new Error("Invalid check-in date.");
  }

  return db.transaction(
    "rw",
    db.budgetCycles,
    db.transactions,
    db.dailyCheckIns,
    async () => {
      const cycles = await db.budgetCycles.toArray();

      const cycle = cycles.find(
        (item) =>
          date >= item.startDate &&
          date <= item.endDate
      );

      if (!cycle) {
        throw new Error(
          "This date is outside your budget cycles."
        );
      }

      const transactions = await db.transactions
        .where("date")
        .equals(date)
        .toArray();

      const expenses = transactions.filter(
        (item) =>
          item.type === "expense" &&
          item.cycleId === cycle.id
      );

      const totalSpent = expenses.reduce(
        (sum, item) => sum + item.amount,
        0
      );

      await db.dailyCheckIns.put({
        date,
        cycleId: cycle.id,
        totalSpent,
        expenseCount: expenses.length,
        status:
          expenses.length > 0
            ? "confirmed"
            : "no-spend",
        createdAt: getCurrentTimestamp(),
      });

      return date;
    }
  );
}

// ========================================
// REMOVE CHECK-IN
// ========================================

export async function undoCheckIn(date) {
  await db.dailyCheckIns.delete(date);
}

// ========================================
// ACCOUNTABILITY STREAKS
// ========================================

export async function getStreakStats() {
  const checkIns = await db.dailyCheckIns.toArray();

  const today = getToday();

  const dates = [
    ...new Set(
      checkIns
        .map((item) => item.date)
        .filter(
          (date) =>
            isValidDate(date) && date <= today
        )
    ),
  ].sort();

  const confirmedDates = new Set(dates);

  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let previousDate = null;

  for (const date of dates) {
    if (
      previousDate &&
      getPreviousDay(date) === previousDate
    ) {
      runningStreak++;
    } else {
      runningStreak = 1;
    }

    longestStreak = Math.max(
      longestStreak,
      runningStreak
    );

    previousDate = date;
  }

  // Today's check-in is optional until the day ends.
  let cursor = confirmedDates.has(today)
    ? today
    : getPreviousDay(today);

  while (confirmedDates.has(cursor)) {
    currentStreak++;
    cursor = getPreviousDay(cursor);
  }

  return {
    currentStreak,
    longestStreak,
    totalConfirmedDays: dates.length,
    todayConfirmed: confirmedDates.has(today),
  };
}

// ========================================
// CALENDAR DATA
// ========================================

export async function getCalendarData(
  startDate,
  endDate
) {
  return db.transaction(
    "r",
    db.budgetCycles,
    db.envelopes,
    db.transactions,
    db.dailyCheckIns,
    async () => {
      const [
        cycles,
        envelopes,
        transactions,
        checkIns,
        streaks,
      ] = await Promise.all([
        db.budgetCycles.toArray(),

        db.envelopes.toArray(),

        db.transactions
          .where("date")
          .between(startDate, endDate, true, true)
          .toArray(),

        db.dailyCheckIns
          .where("date")
          .between(startDate, endDate, true, true)
          .toArray(),

        getStreakStats(),
      ]);

      const envelopeNames = Object.fromEntries(
        envelopes.map((item) => [
          item.id,
          item.name,
        ])
      );

      const days = {};

      function getDay(date) {
        if (!days[date]) {
          days[date] = {
            date,
            totalSpent: 0,
            expenses: [],
            checkIn: null,
          };
        }

        return days[date];
      }

      for (const transaction of transactions) {
        if (transaction.type !== "expense") {
          continue;
        }

        const day = getDay(transaction.date);

        day.totalSpent += transaction.amount;

        day.expenses.push({
          ...transaction,
          envelopeName:
            envelopeNames[transaction.envelopeId] ||
            "Unknown envelope",
        });
      }

      for (const checkIn of checkIns) {
        getDay(checkIn.date).checkIn = checkIn;
      }

      return {
        days,
        cycles,
        streaks,
      };
    }
  );
}