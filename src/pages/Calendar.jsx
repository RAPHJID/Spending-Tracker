import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";

import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameMonth,
} from "date-fns";

import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
  CheckCircle2,
  CalendarDays,
  ReceiptText,
  Plus,
  RotateCcw,
  ArrowRight,
} from "lucide-react";

import {
  getCalendarData,
  confirmDay,
  undoCheckIn,
} from "../services/calendarService";

import { formatMoney } from "../utils/money";

import {
  getToday,
  formatDate,
} from "../utils/dates";

const weekdays = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

function Calendar() {
  const today = getToday();

  const [month, setMonth] = useState(
    startOfMonth(parseISO(today))
  );

  const [selectedDate, setSelectedDate] =
    useState(today);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const firstDay = startOfWeek(
    startOfMonth(month),
    { weekStartsOn: 1 }
  );

  const lastDay = endOfWeek(
    endOfMonth(month),
    { weekStartsOn: 1 }
  );

  const calendarDates = eachDayOfInterval({
    start: firstDay,
    end: lastDay,
  });

  const rangeStart = format(
    firstDay,
    "yyyy-MM-dd"
  );

  const rangeEnd = format(
    lastDay,
    "yyyy-MM-dd"
  );

  const data = useLiveQuery(
    () => getCalendarData(rangeStart, rangeEnd),
    [rangeStart, rangeEnd]
  );

  function changeMonth(direction) {
    const nextMonth =
      direction === "next"
        ? addMonths(month, 1)
        : subMonths(month, 1);

    setMonth(nextMonth);

    setSelectedDate(
      isSameMonth(nextMonth, parseISO(today))
        ? today
        : format(nextMonth, "yyyy-MM-dd")
    );

    setError("");
  }

  function goToToday() {
    setMonth(startOfMonth(parseISO(today)));
    setSelectedDate(today);
    setError("");
  }

  async function handleCheckIn() {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await confirmDay(selectedDate);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleUndo() {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await undoCheckIn(selectedDate);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (data === undefined) {
    return (
      <p className="text-muted">
        Loading calendar...
      </p>
    );
  }

  const { days, cycles, streaks } = data;

  if (cycles.length === 0) {
    return (
      <section className="card empty-state">
        <div className="empty-state-icon">
          <CalendarDays size={32} />
        </div>

        <h2>Your financial diary starts here.</h2>

        <p>
          Create a budget cycle before tracking
          your daily spending.
        </p>

        <Link
          to="/payday"
          className="btn btn-primary"
        >
          Start budget cycle
        </Link>
      </section>
    );
  }

  function isBudgetDate(date) {
    return cycles.some(
      (cycle) =>
        date >= cycle.startDate &&
        date <= cycle.endDate
    );
  }

  function getDayStatus(date) {
    if (date > today || !isBudgetDate(date)) {
      return "unavailable";
    }

    const day = days[date];

    if (day?.checkIn?.status === "no-spend") {
      return "no-spend";
    }

    if (day?.checkIn) {
      return "confirmed";
    }

    return "unconfirmed";
  }

  const selectedDay = days[selectedDate] || {
    totalSpent: 0,
    expenses: [],
    checkIn: null,
  };

  const selectedStatus =
    getDayStatus(selectedDate);

  const monthKey = format(month, "yyyy-MM");

  const monthlySpending = Object.entries(days)
    .filter(([date]) => date.startsWith(monthKey))
    .reduce(
      (sum, [, day]) => sum + day.totalSpent,
      0
    );

  const confirmedThisMonth = Object.entries(days)
    .filter(
      ([date, day]) =>
        date.startsWith(monthKey) &&
        day.checkIn
    ).length;

  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">
          Your financial diary
        </p>

        <h1 className="page-title">
          Spending calendar
        </h1>

        <p className="page-description">
          Stay accountable, one day at a time.
        </p>
      </header>

      <div className="calendar-streak-grid">
        <section className="card card-dark streak-card">
          <Flame
            size={27}
            className="streak-flame"
          />

          <h2 className="streak-value">
            {streaks.currentStreak} days
          </h2>

          <p className="card-label">
            Current streak
          </p>
        </section>

        <section className="card streak-card">
          <Trophy size={27} />

          <h2 className="streak-value">
            {streaks.longestStreak} days
          </h2>

          <p className="card-label">
            Longest streak
          </p>
        </section>
      </div>

      <div className="calendar-layout">
        <section className="card calendar-card">
          <div className="calendar-header">
            <button
              type="button"
              className="icon-button"
              aria-label="Previous month"
              onClick={() =>
                changeMonth("previous")
              }
            >
              <ChevronLeft size={21} />
            </button>

            <h2>
              {format(month, "MMMM yyyy")}
            </h2>

            <button
              type="button"
              className="icon-button"
              aria-label="Next month"
              onClick={() =>
                changeMonth("next")
              }
            >
              <ChevronRight size={21} />
            </button>
          </div>

          <button
            type="button"
            className="calendar-today-button"
            onClick={goToToday}
          >
            Back to today
          </button>

          <div className="calendar-grid">
            {weekdays.map((day) => (
              <div
                className="calendar-weekday"
                key={day}
              >
                {day}
              </div>
            ))}

            {calendarDates.map((day) => {
              const date = format(
                day,
                "yyyy-MM-dd"
              );

              const inMonth = isSameMonth(
                day,
                month
              );

              const status = getDayStatus(date);

              const dayData = days[date];

              const selected =
                date === selectedDate;

              return (
                <button
                  type="button"
                  key={date}
                  disabled={!inMonth}
                  aria-pressed={selected}
                  aria-label={`${formatDate(date)}, ${status}`}
                  className={[
                    "calendar-day",
                    `day-${status}`,
                    selected ? "day-selected" : "",
                    !inMonth ? "day-outside" : "",
                    date === today ? "day-today" : "",
                  ].join(" ")}
                  onClick={() => {
                    setSelectedDate(date);
                    setError("");
                  }}
                >
                  <span className="calendar-day-number">
                    {format(day, "d")}
                  </span>

                  {inMonth &&
                    status !== "unavailable" && (
                      <span className="calendar-day-amount">
                        {dayData?.expenses.length ||
                        dayData?.checkIn
                          ? (
                              (dayData?.totalSpent || 0) /
                              100
                            ).toFixed(2)
                          : "—"}
                      </span>
                    )}

                  {inMonth &&
                    dayData?.checkIn && (
                      <CheckCircle2
                        size={12}
                        className="calendar-day-check"
                      />
                    )}
                </button>
              );
            })}
          </div>

          <div className="calendar-legend">
            <span>
              <i className="legend-confirmed" />
              Confirmed
            </span>

            <span>
              <i className="legend-no-spend" />
              No spending
            </span>

            <span>
              <i className="legend-unconfirmed" />
              Unconfirmed
            </span>

            <span>
              <i className="legend-unavailable" />
              Unavailable
            </span>
          </div>

          <div className="calendar-month-summary">
            <div>
              <p className="card-label">
                Monthly spending
              </p>

              <strong>
                {formatMoney(monthlySpending)}
              </strong>
            </div>

            <div>
              <p className="card-label">
                Days confirmed
              </p>

              <strong>
                {confirmedThisMonth}
              </strong>
            </div>
          </div>
        </section>

        <aside className="calendar-details">
          <section className="card">
            <p className="page-eyebrow">
              Selected day
            </p>

            <h2 className="calendar-selected-date">
              {formatDate(selectedDate)}
            </h2>

            {selectedStatus === "unavailable" ? (
              <p className="text-muted calendar-message">
                This date is in the future or
                outside your budget cycles.
              </p>
            ) : (
              <>
                <p className="card-label">
                  Total spent
                </p>

                <h2 className="money-value calendar-selected-total">
                  {formatMoney(
                    selectedDay.totalSpent
                  )}
                </h2>

                <div className="calendar-expenses">
                  {selectedDay.expenses.length === 0 ? (
                    <p className="text-muted calendar-message">
                      No expenses recorded for
                      this day.
                    </p>
                  ) : (
                    selectedDay.expenses.map(
                      (expense) => (
                        <div
                          className="calendar-expense-row"
                          key={expense.id}
                        >
                          <div className="transaction-icon">
                            <ReceiptText size={18} />
                          </div>

                          <div className="calendar-expense-info">
                            <strong>
                              {expense.description ||
                                "Expense"}
                            </strong>

                            <p>
                              {expense.envelopeName}
                            </p>
                          </div>

                          <strong>
                            {formatMoney(expense.amount)}
                          </strong>
                        </div>
                      )
                    )
                  )}
                </div>

                {selectedDay.checkIn ? (
                  <>
                    <div className="calendar-confirmed-message">
                      <CheckCircle2 size={22} />

                      <div>
                        <strong>
                          {selectedStatus === "no-spend"
                            ? "No-spend day confirmed"
                            : "Records confirmed"}
                        </strong>

                        <p>
                          This day counts toward
                          your accountability streak.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline btn-block"
                      onClick={handleUndo}
                      disabled={saving}
                    >
                      <RotateCcw size={16} />
                      Undo confirmation
                    </button>
                  </>
                ) : (
                  <>
                    <p className="calendar-message">
                      {selectedDay.expenses.length > 0
                        ? "Confirm that all expenses for this day have been recorded."
                        : "Confirm only if you genuinely spent nothing on this day."}
                    </p>

                    <button
                      type="button"
                      className="btn btn-primary btn-block"
                      onClick={handleCheckIn}
                      disabled={saving}
                    >
                      <CheckCircle2 size={18} />

                      {saving
                        ? "Saving..."
                        : selectedDay.expenses.length > 0
                        ? "Confirm daily records"
                        : "Confirm no spending"}
                    </button>
                  </>
                )}

                {error && (
                  <p
                    className="form-error"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <Link
                  to={`/record?date=${selectedDate}`}
                  className="btn btn-outline btn-block calendar-record-button"
                >
                  <Plus size={18} />
                  Record expense
                </Link>
              </>
            )}
          </section>

          <section className="dashboard-reminder">
            <Flame size={25} />

            <h3>Consistency over perfection.</h3>

            <p>
              Your streak measures how consistently
              you account for your money, not how
              little you spend.
            </p>

            <Link
              to="/transactions"
              className="back-link calendar-history-link"
            >
              View transactions
              <ArrowRight size={15} />
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}

export default Calendar;