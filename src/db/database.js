import Dexie from "dexie";

export const db = new Dexie("MarginDB");

db.version(1).stores({
  budgetCycles: "++id, startDate, endDate, status",

  envelopes: "++id, cycleId, name, type, isProtected",

  transactions:
    "++id, cycleId, envelopeId, type, date, createdAt",

  dailyCheckIns: "&date, createdAt",

  settings: "&key",
});