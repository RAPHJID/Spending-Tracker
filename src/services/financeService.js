import { db } from "../db/database";
import { toMinorUnits } from "../utils/money";

import {
  getToday,
  getDaysRemaining,
  getNextPayday,
  getCycleEndDate,
  getCurrentTimestamp,
  isValidDate,
} from "../utils/dates";

// ========================================
// BUDGET CYCLES
// ========================================

export async function createBudgetCycle({
  salary,
  startDate = getToday(),
  nextPayday,
}) {
  const salaryAmount = toMinorUnits(salary);

  if (salaryAmount <= 0) {
    throw new Error("Salary must be greater than zero.");
  }

  if (!isValidDate(startDate)) {
    throw new Error("Invalid start date.");
  }

  if (startDate > getToday()) {
    throw new Error("Start date cannot be in the future.");
  }

  const payday = nextPayday || getNextPayday(startDate);

  if (!isValidDate(payday) || payday <= startDate) {
    throw new Error("Invalid next payday.");
  }

  return db.transaction(
    "rw",
    db.budgetCycles,
    db.transactions,
    async () => {
      const activeCycle = await db.budgetCycles
        .where("status")
        .equals("active")
        .first();

      if (activeCycle) {
        throw new Error(
          "An active budget cycle already exists."
        );
      }

      const cycleId = await db.budgetCycles.add({
        salary: salaryAmount,
        startDate,
        endDate: getCycleEndDate(payday),
        nextPayday: payday,
        status: "active",
        createdAt: getCurrentTimestamp(),
      });

      await db.transactions.add({
        cycleId,
        envelopeId: null,
        type: "income",
        amount: salaryAmount,
        description: "Salary received",
        date: startDate,
        createdAt: getCurrentTimestamp(),
      });

      return cycleId;
    }
  );
}

export async function getActiveCycle() {
  return db.budgetCycles
    .where("status")
    .equals("active")
    .first();
}

export async function getAllCycles() {
  return db.budgetCycles
    .orderBy("startDate")
    .reverse()
    .toArray();
}

// ========================================
// ENVELOPES
// ========================================

export async function createEnvelope({
  cycleId,
  name,
  amount,
  type = "spending",
  isProtected = false,
}) {
  const allocation = toMinorUnits(amount);
  const cleanName = name?.trim();

  if (!cleanName) {
    throw new Error("Envelope name is required.");
  }

  if (!["spending", "savings", "emergency", "obligation"].includes(type)) {
    throw new Error("Invalid envelope type.");
  }

  if (allocation <= 0) {
    throw new Error("Allocation must be greater than zero.");
  }

  return db.transaction(
    "rw",
    db.budgetCycles,
    db.envelopes,
    async () => {
      const cycle = await db.budgetCycles.get(cycleId);

      if (!cycle || cycle.status !== "active") {
        throw new Error("Active budget cycle not found.");
      }

      const envelopes = await db.envelopes
        .where("cycleId")
        .equals(cycleId)
        .toArray();

      const duplicate = envelopes.some(
        (envelope) =>
          envelope.name.toLowerCase() ===
          cleanName.toLowerCase()
      );

      if (duplicate) {
        throw new Error("Envelope already exists.");
      }

      const allocated = envelopes.reduce(
        (total, envelope) =>
          total + envelope.allocatedAmount,
        0
      );

      if (allocated + allocation > cycle.salary) {
        throw new Error("Insufficient unallocated funds.");
      }

      return db.envelopes.add({
        cycleId,
        name: cleanName,
        allocatedAmount: allocation,
        type,
        isProtected: type === "savings" || isProtected,
        createdAt: getCurrentTimestamp(),
      });
    }
  );
}

export async function getEnvelopes(cycleId) {
  return db.envelopes
    .where("cycleId")
    .equals(cycleId)
    .toArray();
}

export async function getUnallocatedAmount(cycleId) {
  const cycle = await db.budgetCycles.get(cycleId);

  if (!cycle) {
    throw new Error("Budget cycle not found.");
  }

  const envelopes = await getEnvelopes(cycleId);

  const allocated = envelopes.reduce(
    (total, envelope) =>
      total + envelope.allocatedAmount,
    0
  );

  return cycle.salary - allocated;
}

// ========================================
// ENVELOPE BALANCES
// ========================================

export async function getEnvelopeBalance(envelopeId) {
  const envelope = await db.envelopes.get(envelopeId);

  if (!envelope) {
    throw new Error("Envelope not found.");
  }

  const transactions = await db.transactions
    .where("cycleId")
    .equals(envelope.cycleId)
    .toArray();

  let balance = envelope.allocatedAmount;

  for (const transaction of transactions) {
    if (
      transaction.type === "expense" &&
      transaction.envelopeId === envelopeId
    ) {
      balance -= transaction.amount;
    }

    if (transaction.type === "transfer") {
      if (transaction.envelopeId === envelopeId) {
        balance -= transaction.amount;
      }

      if (transaction.toEnvelopeId === envelopeId) {
        balance += transaction.amount;
      }
    }
  }

  return balance;
}

export async function getEnvelopesWithBalances(cycleId) {
  const envelopes = await getEnvelopes(cycleId);

  return Promise.all(
    envelopes.map(async (envelope) => ({
      ...envelope,
      balance: await getEnvelopeBalance(envelope.id),
    }))
  );
}

// ========================================
// EXPENSES
// ========================================

export async function recordExpense({
  envelopeId,
  amount,
  description = "",
  date = getToday(),
  confirmProtected = false,
}) {
  const expenseAmount = toMinorUnits(amount);

  if (expenseAmount <= 0) {
    throw new Error("Expense must be greater than zero.");
  }

  if (!isValidDate(date) || date > getToday()) {
    throw new Error("Invalid expense date.");
  }

  return db.transaction(
    "rw",
    db.envelopes,
    db.budgetCycles,
    db.transactions,
    db.dailyCheckIns,
    async () => {
      const envelope = await db.envelopes.get(envelopeId);

      if (!envelope) {
        throw new Error("Envelope not found.");
      }

      const cycle = await db.budgetCycles.get(
        envelope.cycleId
      );

      if (!cycle || cycle.status !== "active") {
        throw new Error("Active budget cycle not found.");
      }

      if (date < cycle.startDate || date > cycle.endDate) {
        throw new Error("Expense is outside the budget cycle.");
      }

      if (envelope.isProtected && !confirmProtected) {
        throw new Error(
          "This envelope is protected. Confirm the withdrawal."
        );
      }

      if (envelope.isProtected && !description.trim()) {
        throw new Error("A withdrawal reason is required.");
      }

      const balance = await getEnvelopeBalance(envelopeId);

      const transactionId = await db.transactions.add({
        cycleId: envelope.cycleId,
        envelopeId,
        type: "expense",
        amount: expenseAmount,
        description: description.trim(),
        date,
        exceededBalance: expenseAmount > balance,
        protectedWithdrawal: envelope.isProtected,
        createdAt: getCurrentTimestamp(),
      });

      await db.dailyCheckIns.delete(date);

      return transactionId;
    }
  );
}

// ========================================
// ENVELOPE TRANSFERS
// ========================================

export async function transferMoney({
  fromEnvelopeId,
  toEnvelopeId,
  amount,
  description = "",
  confirmProtected = false,
}) {
  const transferAmount = toMinorUnits(amount);

  if (transferAmount <= 0) {
    throw new Error("Transfer amount must be positive.");
  }

  if (fromEnvelopeId === toEnvelopeId) {
    throw new Error("Select two different envelopes.");
  }

  return db.transaction(
    "rw",
    db.envelopes,
    db.budgetCycles,
    db.transactions,
    async () => {
      const from = await db.envelopes.get(fromEnvelopeId);
      const to = await db.envelopes.get(toEnvelopeId);

      if (!from || !to) {
        throw new Error("Envelope not found.");
      }

      if (from.cycleId !== to.cycleId) {
        throw new Error(
          "Envelopes must belong to the same cycle."
        );
      }

      const cycle = await db.budgetCycles.get(from.cycleId);
      const today = getToday();

      if (
        !cycle ||
        cycle.status !== "active" ||
        today < cycle.startDate ||
        today > cycle.endDate
      ) {
        throw new Error("No valid active budget cycle.");
      }

      if (from.isProtected && !confirmProtected) {
        throw new Error("Confirm the protected withdrawal.");
      }

      if (from.isProtected && !description.trim()) {
        throw new Error("A withdrawal reason is required.");
      }

      const balance = await getEnvelopeBalance(from.id);

      if (transferAmount > balance) {
        throw new Error("Insufficient envelope balance.");
      }

      return db.transactions.add({
        cycleId: from.cycleId,
        envelopeId: from.id,
        toEnvelopeId: to.id,
        type: "transfer",
        amount: transferAmount,
        description: description.trim(),
        protectedWithdrawal: from.isProtected,
        date: today,
        createdAt: getCurrentTimestamp(),
      });
    }
  );
}

// ========================================
// TRANSACTION HISTORY
// ========================================

export async function getTransactions(cycleId) {
  const transactions = await db.transactions
    .where("cycleId")
    .equals(cycleId)
    .toArray();

  return transactions.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.createdAt.localeCompare(a.createdAt)
  );
}

export async function getDailyExpenses(date = getToday()) {
  const transactions = await db.transactions
    .where("date")
    .equals(date)
    .toArray();

  return transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce(
      (total, transaction) => total + transaction.amount,
      0
    );
}

// ========================================
// DASHBOARD SUMMARY
// ========================================

export async function getDashboardSummary() {
  const cycle = await getActiveCycle();

  if (!cycle) {
    return null;
  }

  const envelopes = await getEnvelopesWithBalances(cycle.id);
  const transactions = await getTransactions(cycle.id);

  const spendingBalance = envelopes
    .filter(
      (envelope) =>
        envelope.type === "spending" &&
        !envelope.isProtected
    )
    .reduce(
      (total, envelope) => total + envelope.balance,
      0
    );

  const savingsBalance = envelopes
    .filter((envelope) => envelope.type === "savings")
    .reduce(
      (total, envelope) => total + envelope.balance,
      0
    );

  const totalSpent = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce(
      (total, transaction) => total + transaction.amount,
      0
    );

  const savingsWithdrawals = transactions
    .filter(
      (transaction) =>
        transaction.protectedWithdrawal &&
        envelopes.some(
          (envelope) =>
            envelope.id === transaction.envelopeId &&
            envelope.type === "savings"
        )
    )
    .reduce(
      (total, transaction) => total + transaction.amount,
      0
    );

  const daysRemaining = getDaysRemaining(cycle.endDate);

  const dailyAllowance =
    daysRemaining > 0
      ? Math.floor(
          Math.max(0, spendingBalance) / daysRemaining
        )
      : 0;

  return {
    cycle,
    envelopes,
    totalIncome: cycle.salary,
    totalSpent,
    spendingBalance,
    savingsBalance,
    savingsWithdrawals,
    totalRemaining: cycle.salary - totalSpent,
    unallocated: await getUnallocatedAmount(cycle.id),
    spentToday: await getDailyExpenses(),
    daysRemaining,
    dailyAllowance,
  };
}
// ========================================
// COMPLETE PAYDAY ALLOCATION
// ========================================

export async function createCompleteBudget({
  salary,
  startDate = getToday(),
  nextPayday,
  envelopes,
}) {
  const salaryAmount = toMinorUnits(salary);

  if (salaryAmount <= 0) {
    throw new Error("Salary must be greater than zero.");
  }

  if (!Array.isArray(envelopes) || envelopes.length === 0) {
    throw new Error("Create at least one envelope.");
  }

  const totalAllocation = envelopes.reduce(
    (total, envelope) =>
      total + toMinorUnits(envelope.amount),
    0
  );

  if (totalAllocation > salaryAmount) {
    throw new Error(
      "Total allocation cannot exceed your salary."
    );
  }

  return db.transaction(
    "rw",
    db.budgetCycles,
    db.envelopes,
    db.transactions,
    async () => {
      const cycleId = await createBudgetCycle({
        salary,
        startDate,
        nextPayday,
      });

      for (const envelope of envelopes) {
        await createEnvelope({
          cycleId,
          name: envelope.name,
          amount: envelope.amount,
          type: envelope.type,
          isProtected: envelope.isProtected,
        });
      }

      return cycleId;
    }
  );
}

// ========================================
// DELETE EXPENSE
// ========================================

export async function deleteExpense(transactionId) {
  return db.transaction(
    "rw",
    db.transactions,
    db.dailyCheckIns,
    async () => {
      const transaction =
        await db.transactions.get(transactionId);

      if (!transaction) {
        throw new Error("Transaction not found.");
      }

      if (transaction.type !== "expense") {
        throw new Error(
          "Only expense transactions can be deleted."
        );
      }

      await db.transactions.delete(transactionId);

      // The affected day must be confirmed again.
      await db.dailyCheckIns.delete(transaction.date);

      return transaction;
    }
  );
}

// ========================================
// UPDATE EXPENSE
// ========================================

export async function updateExpense({
  transactionId,
  envelopeId,
  amount,
  description = "",
  date = getToday(),
  confirmProtected = false,
}) {
  const expenseAmount = toMinorUnits(amount);
  const cleanDescription = description.trim();

  if (expenseAmount <= 0) {
    throw new Error("Expense must be greater than zero.");
  }

  if (!isValidDate(date) || date > getToday()) {
    throw new Error("Invalid expense date.");
  }

  return db.transaction(
    "rw",
    db.transactions,
    db.envelopes,
    db.budgetCycles,
    db.dailyCheckIns,
    async () => {
      const original = await db.transactions.get(transactionId);

      if (!original || original.type !== "expense") {
        throw new Error("Expense not found.");
      }

      const envelope = await db.envelopes.get(envelopeId);

      if (!envelope) {
        throw new Error("Envelope not found.");
      }

      if (envelope.cycleId !== original.cycleId) {
        throw new Error(
          "Cannot move an expense to another budget cycle."
        );
      }

      const cycle = await db.budgetCycles.get(original.cycleId);

      if (!cycle || cycle.status !== "active") {
        throw new Error("This budget cycle is not active.");
      }

      if (date < cycle.startDate || date > cycle.endDate) {
        throw new Error(
          "Expense date must be within the budget cycle."
        );
      }

      if (envelope.isProtected) {
        if (!confirmProtected) {
          throw new Error("Confirm the protected withdrawal.");
        }

        if (!cleanDescription) {
          throw new Error("A withdrawal reason is required.");
        }
      }

      let availableBalance =
        await getEnvelopeBalance(envelopeId);

      // Temporarily restore the original expense
      // when calculating the updated balance.
      if (original.envelopeId === envelopeId) {
        availableBalance += original.amount;
      }

      await db.transactions.update(transactionId, {
        envelopeId,
        amount: expenseAmount,
        description: cleanDescription,
        date,
        exceededBalance: expenseAmount > availableBalance,
        protectedWithdrawal: envelope.isProtected,
        updatedAt: getCurrentTimestamp(),
      });

      // Both affected days require confirmation again.
      await db.dailyCheckIns.delete(original.date);

      if (original.date !== date) {
        await db.dailyCheckIns.delete(date);
      }

      return transactionId;
    }
  );
}