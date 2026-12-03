import { db } from "../db/database";

import {
  getToday,
  getCurrentTimestamp,
  isValidDate,
} from "../utils/dates";

const BACKUP_VERSION = 1;

const TABLE_NAMES = [
  "budgetCycles",
  "envelopes",
  "transactions",
  "dailyCheckIns",
  "settings",
];

// ========================================
// STORAGE INFORMATION
// ========================================

export async function getStorageInfo() {
  const [
    budgetCycles,
    envelopes,
    transactions,
    dailyCheckIns,
    lastBackup,
  ] = await Promise.all([
    db.budgetCycles.count(),
    db.envelopes.count(),
    db.transactions.count(),
    db.dailyCheckIns.count(),
    db.settings.get("lastBackup"),
  ]);

  return {
    budgetCycles,
    envelopes,
    transactions,
    dailyCheckIns,
    lastBackup: lastBackup?.value ?? null,
  };
}

// ========================================
// EXPORT BACKUP
// ========================================

export async function exportBackup() {
  const exportedAt = getCurrentTimestamp();

  const backup = await db.transaction(
    "r",
    TABLE_NAMES.map((name) => db.table(name)),
    async () => {
      const data = {};

      for (const name of TABLE_NAMES) {
        data[name] = await db.table(name).toArray();
      }

      return {
        application: "Margin",
        version: BACKUP_VERSION,
        exportedAt,
        currency: "QAR",
        data,
      };
    }
  );

  const json = JSON.stringify(backup, null, 2);

  const blob = new Blob([json], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `margin-backup-${getToday()}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  await db.settings.put({
    key: "lastBackup",
    value: exportedAt,
  });

  return backup;
}

// ========================================
// VALIDATE BACKUP
// ========================================

function requireValid(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function validateUniqueKeys(records, key, tableName) {
  const keys = new Set();

  for (const record of records) {
    requireValid(
      record &&
        typeof record === "object" &&
        !Array.isArray(record),
      `Invalid record in ${tableName}.`
    );

    const value = record[key];

    requireValid(
      key === "id"
        ? isPositiveInteger(value)
        : typeof value === "string" && value.length > 0,
      `Invalid key in ${tableName}.`
    );

    requireValid(
      !keys.has(value),
      `Duplicate key in ${tableName}.`
    );

    keys.add(value);
  }
}

export function validateBackup(backup) {
  requireValid(
    backup && typeof backup === "object",
    "Invalid backup file."
  );

  requireValid(
    backup.application === "Margin",
    "This file is not a Margin backup."
  );

  requireValid(
    backup.version === BACKUP_VERSION,
    "Unsupported backup version."
  );

  requireValid(
    backup.currency === "QAR",
    "Unsupported backup currency."
  );

  requireValid(
    backup.data && typeof backup.data === "object",
    "Backup data is missing."
  );

  const data = backup.data;

  for (const name of TABLE_NAMES) {
    requireValid(
      Array.isArray(data[name]),
      `Missing or invalid collection: ${name}.`
    );
  }

  validateUniqueKeys(
    data.budgetCycles,
    "id",
    "budgetCycles"
  );

  validateUniqueKeys(
    data.envelopes,
    "id",
    "envelopes"
  );

  validateUniqueKeys(
    data.transactions,
    "id",
    "transactions"
  );

  validateUniqueKeys(
    data.dailyCheckIns,
    "date",
    "dailyCheckIns"
  );

  validateUniqueKeys(
    data.settings,
    "key",
    "settings"
  );

  const cycles = new Map(
    data.budgetCycles.map((cycle) => [
      cycle.id,
      cycle,
    ])
  );

  const envelopes = new Map(
    data.envelopes.map((envelope) => [
      envelope.id,
      envelope,
    ])
  );

  const validEnvelopeTypes = [
    "spending",
    "savings",
    "emergency",
    "obligation",
  ];

  const validTransactionTypes = [
    "income",
    "expense",
    "transfer",
  ];

  // Validate budget cycles.

  for (const cycle of data.budgetCycles) {
    requireValid(
      isPositiveInteger(cycle.salary),
      "Invalid salary in budget cycle."
    );

    requireValid(
      isValidDate(cycle.startDate) &&
        isValidDate(cycle.endDate) &&
        isValidDate(cycle.nextPayday) &&
        cycle.startDate <= cycle.endDate &&
        cycle.nextPayday > cycle.endDate,
      "Invalid budget cycle dates."
    );

    requireValid(
      ["active", "closed"].includes(cycle.status),
      "Invalid budget cycle status."
    );
  }

  const activeCycles = data.budgetCycles.filter(
    (cycle) => cycle.status === "active"
  );

  requireValid(
    activeCycles.length <= 1,
    "Backup contains multiple active budget cycles."
  );

  // Validate envelopes.

  for (const envelope of data.envelopes) {
    requireValid(
      cycles.has(envelope.cycleId),
      "Envelope references a missing budget cycle."
    );

    requireValid(
      typeof envelope.name === "string" &&
        envelope.name.trim().length > 0,
      "Invalid envelope name."
    );

    requireValid(
      isPositiveInteger(envelope.allocatedAmount),
      "Invalid envelope allocation."
    );

    requireValid(
      validEnvelopeTypes.includes(envelope.type),
      "Invalid envelope type."
    );

    requireValid(
      typeof envelope.isProtected === "boolean",
      "Invalid envelope protection setting."
    );
  }

  for (const cycle of data.budgetCycles) {
    const allocated = data.envelopes
      .filter(
        (envelope) => envelope.cycleId === cycle.id
      )
      .reduce(
        (sum, envelope) =>
          sum + envelope.allocatedAmount,
        0
      );

    requireValid(
      Number.isSafeInteger(allocated) &&
        allocated <= cycle.salary,
      "Envelope allocations exceed the cycle salary."
    );
  }

  // Validate transactions.

  for (const transaction of data.transactions) {
    const cycle = cycles.get(transaction.cycleId);

    requireValid(
      cycle,
      "Transaction references a missing budget cycle."
    );

    requireValid(
      validTransactionTypes.includes(transaction.type),
      "Invalid transaction type."
    );

    requireValid(
      isPositiveInteger(transaction.amount),
      "Invalid transaction amount."
    );

    requireValid(
      isValidDate(transaction.date) &&
        transaction.date >= cycle.startDate &&
        transaction.date <= cycle.endDate &&
        transaction.date <= getToday(),
      "Invalid transaction date."
    );

    requireValid(
      typeof transaction.description === "string",
      "Invalid transaction description."
    );

    if (transaction.type !== "income") {
      const envelope = envelopes.get(
        transaction.envelopeId
      );

      requireValid(
        envelope &&
          envelope.cycleId === transaction.cycleId,
        "Transaction references an invalid envelope."
      );
    }

    if (transaction.type === "transfer") {
      const destination = envelopes.get(
        transaction.toEnvelopeId
      );

      requireValid(
        destination &&
          destination.cycleId === transaction.cycleId &&
          transaction.envelopeId !==
            transaction.toEnvelopeId,
        "Invalid transfer destination."
      );
    }
  }

  // Validate salary transactions.

  for (const cycle of data.budgetCycles) {
    const income = data.transactions.filter(
      (transaction) =>
        transaction.cycleId === cycle.id &&
        transaction.type === "income"
    );

    requireValid(
      income.length === 1 &&
        income[0].amount === cycle.salary,
      "Salary transaction does not match budget cycle."
    );
  }

  // Validate daily check-ins.

  for (const checkIn of data.dailyCheckIns) {
    const cycle = cycles.get(checkIn.cycleId);

    requireValid(
      cycle,
      "Check-in references a missing budget cycle."
    );

    requireValid(
      isValidDate(checkIn.date) &&
        checkIn.date >= cycle.startDate &&
        checkIn.date <= cycle.endDate &&
        checkIn.date <= getToday(),
      "Invalid check-in date."
    );

    requireValid(
      ["confirmed", "no-spend"].includes(
        checkIn.status
      ),
      "Invalid check-in status."
    );

    const expenses = data.transactions.filter(
      (transaction) =>
        transaction.type === "expense" &&
        transaction.date === checkIn.date &&
        transaction.cycleId === checkIn.cycleId
    );

    const totalSpent = expenses.reduce(
      (sum, transaction) =>
        sum + transaction.amount,
      0
    );

    requireValid(
      checkIn.totalSpent === totalSpent &&
        checkIn.expenseCount === expenses.length &&
        checkIn.status ===
          (expenses.length > 0
            ? "confirmed"
            : "no-spend"),
      "Check-in does not match recorded expenses."
    );
  }

  return backup;
}

// ========================================
// READ BACKUP FILE
// ========================================

export async function readBackupFile(file) {
  if (!file) {
    throw new Error("Select a backup file.");
  }

  const text = await file.text();

  let backup;

  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error("The file contains invalid JSON.");
  }

  return validateBackup(backup);
}

// ========================================
// RESTORE BACKUP
// ========================================

export async function restoreBackup(backup) {
  validateBackup(backup);

  await db.transaction(
    "rw",
    TABLE_NAMES.map((name) => db.table(name)),
    async () => {
      for (const name of TABLE_NAMES) {
        await db.table(name).clear();
      }

      for (const name of TABLE_NAMES) {
        const records = backup.data[name];

        if (records.length > 0) {
          await db.table(name).bulkAdd(records);
        }
      }

      await db.settings.put({
        key: "lastRestore",
        value: getCurrentTimestamp(),
      });
    }
  );

  return true;
}

// ========================================
// RESET ALL DATA
// ========================================

export async function resetAllData(confirmation) {
  if (confirmation !== "RESET") {
    throw new Error(
      'Type "RESET" to confirm this action.'
    );
  }

  await db.transaction(
    "rw",
    TABLE_NAMES.map((name) => db.table(name)),
    async () => {
      for (const name of TABLE_NAMES) {
        await db.table(name).clear();
      }
    }
  );

  return true;
}