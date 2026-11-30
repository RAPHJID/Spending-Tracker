import {
  format,
  differenceInCalendarDays,
  addMonths,
  subDays,
  parseISO,
  isValid,
} from "date-fns";

export function getToday() {
  return format(new Date(), "yyyy-MM-dd");
}

export function isValidDate(date) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsed = parseISO(date);

  return (
    isValid(parsed) &&
    format(parsed, "yyyy-MM-dd") === date
  );
}

export function formatDate(date) {
  return format(parseISO(date), "dd MMM yyyy");
}

export function getDaysRemaining(
  endDate,
  currentDate = getToday()
) {
  return Math.max(
    0,
    differenceInCalendarDays(
      parseISO(endDate),
      parseISO(currentDate)
    ) + 1
  );
}

export function getNextPayday(startDate) {
  return format(
    addMonths(parseISO(startDate), 1),
    "yyyy-MM-dd"
  );
}

export function getCycleEndDate(nextPayday) {
  return format(
    subDays(parseISO(nextPayday), 1),
    "yyyy-MM-dd"
  );
}

export function getPreviousDay(date) {
  return format(
    subDays(parseISO(date), 1),
    "yyyy-MM-dd"
  );
}

export function getCurrentTimestamp() {
  return new Date().toISOString();
}