export function toMinorUnits(amount) {
  const value = String(amount).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error("Enter a valid monetary amount.");
  }

  const [whole, fraction = ""] = value.split(".");

  const result =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(result)) {
    throw new Error("Amount exceeds the supported limit.");
  }

  return result;
}

export function fromMinorUnits(amount) {
  return amount / 100;
}

export function formatMoney(amount, currency = "QAR") {
  return new Intl.NumberFormat("en-QA", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(fromMinorUnits(amount));
}

export function isValidAmount(amount) {
  try {
    return toMinorUnits(amount) > 0;
  } catch {
    return false;
  }
}