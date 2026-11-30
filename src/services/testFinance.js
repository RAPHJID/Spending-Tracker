import { db } from "../db/database";

import {
  createBudgetCycle,
  createEnvelope,
  recordExpense,
  getDashboardSummary,
  getActiveCycle,
} from "./financeService";

import { formatMoney } from "../utils/money";

export async function testFinance() {
  try {
    const existingCycle = await getActiveCycle();

    if (existingCycle) {
      console.warn(
        "An active cycle already exists. Test skipped."
      );

      return;
    }

    const cycleId = await createBudgetCycle({
      salary: 1500,
    });

    const foodId = await createEnvelope({
      cycleId,
      name: "Food",
      amount: 300,
    });

    await createEnvelope({
      cycleId,
      name: "Daily expenses",
      amount: 200,
    });

    await createEnvelope({
      cycleId,
      name: "Savings",
      amount: 800,
      type: "savings",
    });

    await createEnvelope({
      cycleId,
      name: "Obligations",
      amount: 150,
      type: "obligation",
    });

    await createEnvelope({
      cycleId,
      name: "Emergency",
      amount: 50,
      type: "emergency",
    });

    await recordExpense({
      envelopeId: foodId,
      amount: 12.5,
      description: "Lunch",
    });

    const summary = await getDashboardSummary();

    console.log("FINANCIAL ENGINE TEST");

    console.table(
      summary.envelopes.map((envelope) => ({
        name: envelope.name,
        allocated: formatMoney(envelope.allocatedAmount),
        balance: formatMoney(envelope.balance),
      }))
    );

    console.log("Total income:", formatMoney(summary.totalIncome));
    console.log("Total spent:", formatMoney(summary.totalSpent));
    console.log("Spending balance:", formatMoney(summary.spendingBalance));
    console.log("Savings:", formatMoney(summary.savingsBalance));
    console.log("Remaining:", formatMoney(summary.totalRemaining));
    console.log("Unallocated:", formatMoney(summary.unallocated));
    console.log("Days remaining:", summary.daysRemaining);
    console.log("Daily allowance:", formatMoney(summary.dailyAllowance));

    console.assert(summary.totalIncome === 150000);
    console.assert(summary.totalSpent === 1250);
    console.assert(summary.spendingBalance === 48750);
    console.assert(summary.savingsBalance === 80000);
    console.assert(summary.totalRemaining === 148750);
    console.assert(summary.unallocated === 0);

    console.log("Test execution completed.");
  } catch (error) {
    console.error("Finance test failed:", error);
  }
}

export async function resetTestDatabase() {
  await db.delete();
  window.location.reload();
}