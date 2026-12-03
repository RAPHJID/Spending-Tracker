import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  getStreakStats,
} from "../services/calendarService";

import {
  Wallet,
  ArrowRight,
  Plus,
  Lock,
  ReceiptText,
  TrendingDown,
  CalendarDays,
  ArrowLeftRight,
  Banknote,
  Shield,
  AlertTriangle,
  Flame,
} from "lucide-react";

import {
  getDashboardSummary,
  getTransactions,
} from "../services/financeService";

import { formatMoney } from "../utils/money";
import { formatDate } from "../utils/dates";

const envelopeIcons = {
  spending: Wallet,
  savings: Lock,
  emergency: Shield,
  obligation: ReceiptText,
};

const transactionIcons = {
  income: Banknote,
  expense: ReceiptText,
  transfer: ArrowLeftRight,
};

function StatCard({ icon: Icon, label, value, danger }) {
  return (
    <section className="card dashboard-stat">
      <div className="dashboard-stat-icon">
        <Icon size={21} />
      </div>

      <p className="card-label">{label}</p>

      <h2
        className={`money-value dashboard-stat-value ${
          danger ? "text-danger" : ""
        }`}
      >
        {value}
      </h2>
    </section>
  );
}

function Dashboard() {
  const data = useLiveQuery(async () => {
    const summary = await getDashboardSummary();

    if (!summary) return null;

    const transactions = await getTransactions(
      summary.cycle.id
    );

    const streaks = await getStreakStats();

return {
  summary,
  streaks,
  recentTransactions: transactions.slice(0, 5),
};
  }, []);

  if (data === undefined) {
    return (
      <p className="text-muted">
        Loading your finances...
      </p>
    );
  }

  if (!data) {
    return (
      <>
        <header className="page-header">
          <p className="page-eyebrow">
            Your financial workspace
          </p>

          <h1 className="page-title">Overview</h1>

          <p className="page-description">
            Every cent accounted for.
            Every day intentional.
          </p>
        </header>

        <section className="card empty-state">
          <div className="empty-state-icon">
            <Wallet size={34} />
          </div>

          <h2>Give your money a purpose.</h2>

          <p>
            Start your first budget cycle by recording
            your salary and allocating your money.
          </p>

          <Link
            to="/payday"
            className="btn btn-primary"
          >
            Start budget cycle
            <ArrowRight size={18} />
          </Link>
        </section>
      </>
    );
  }

const {
  summary,
  recentTransactions,
  streaks,
} = data;

  const overspentEnvelopes = summary.envelopes.filter(
    (envelope) => envelope.balance < 0
  );

  const envelopeNames = Object.fromEntries(
    summary.envelopes.map((envelope) => [
      envelope.id,
      envelope.name,
    ])
  );

  const spentPercentage =
    summary.totalIncome > 0
      ? (summary.totalSpent / summary.totalIncome) * 100
      : 0;

  return (
    <>
      <header className="page-header dashboard-header">
        <div>
          <p className="page-eyebrow">
            Your financial workspace
          </p>

          <h1 className="page-title">
            Stay in control.
          </h1>

          <p className="page-description dashboard-cycle">
            <CalendarDays size={16} />

            {formatDate(summary.cycle.startDate)}
            {" – "}
            {formatDate(summary.cycle.endDate)}
          </p>
        </div>

        <Link
          to="/record"
          className="btn btn-primary"
        >
          <Plus size={19} />
          Record expense
        </Link>
      </header>

      <div className="dashboard-top-grid">
        <section className="card card-dark dashboard-hero">
          <p className="card-label">
            Available spending
          </p>

          <h2 className="money-value dashboard-hero-value">
            {formatMoney(summary.spendingBalance)}
          </h2>

          <p className="dashboard-hero-caption">
            Money available in your daily spending envelopes.
          </p>

          <div className="dashboard-hero-divider" />

          <div className="dashboard-hero-details">
            <div>
              <p className="card-label">
                Daily allowance
              </p>

              <h3 className="dashboard-allowance money-value">
                {formatMoney(summary.dailyAllowance)}
              </h3>
            </div>

            <div>
              <p className="card-label">
                Days remaining
              </p>

              <h3 className="money-value">
                {summary.daysRemaining} days
              </h3>
            </div>
          </div>

          <Link
            to="/record"
            className="btn btn-primary btn-block dashboard-record"
          >
            <Plus size={19} />
            Record expense
          </Link>
        </section>

        <div className="dashboard-stats">
          <StatCard
            icon={ReceiptText}
            label="Spent today"
            value={formatMoney(summary.spentToday)}
          />

          <StatCard
            icon={Lock}
            label="Protected savings"
            value={formatMoney(summary.savingsBalance)}
            danger={summary.savingsBalance < 0}
          />

          <StatCard
            icon={Wallet}
            label="Total remaining"
            value={formatMoney(summary.totalRemaining)}
            danger={summary.totalRemaining < 0}
          />

          <StatCard
            icon={TrendingDown}
            label="Total spent"
            value={formatMoney(summary.totalSpent)}
          />
        </div>
      </div>

      {summary.daysRemaining === 0 && (
        <div className="dashboard-alert">
          <CalendarDays size={22} />

          <div>
            <strong>Your budget cycle has ended.</strong>

            <p>
              Starting a new cycle will be available
              once budget rollover is implemented.
            </p>
          </div>
        </div>
      )}

      {overspentEnvelopes.length > 0 && (
        <div className="dashboard-alert">
          <AlertTriangle size={22} />

          <div>
            <strong>
              {overspentEnvelopes.length} overspent
              {" "}
              {overspentEnvelopes.length === 1
                ? "envelope"
                : "envelopes"}
            </strong>

            <p>
              {overspentEnvelopes
                .map((envelope) => envelope.name)
                .join(", ")}
            </p>
          </div>

          <Link to="/envelopes">
            <ArrowRight size={19} />
          </Link>
        </div>
      )}

      {summary.savingsWithdrawals > 0 && (
        <div className="dashboard-alert">
          <Lock size={22} />

          <div>
            <strong>Protected savings withdrawals</strong>

            <p>
              You have withdrawn{" "}
              {formatMoney(summary.savingsWithdrawals)}
              {" "}from savings this cycle.
            </p>
          </div>
        </div>
      )}

<section className="card dashboard-streak-banner">
  <div className="dashboard-streak-icon">
    <Flame size={28} />
  </div>

  <div className="dashboard-streak-info">
    <p className="card-label">
      Accountability streak
    </p>

    <h2>
      {streaks.currentStreak} days
    </h2>

    <p>
      {streaks.todayConfirmed
        ? "Today's financial records are confirmed."
        : "Your daily check-in is still pending."}
    </p>
  </div>

  <Link
    to="/calendar"
    className="btn btn-outline"
  >
    {streaks.todayConfirmed
      ? "View calendar"
      : "Check in"}

    <ArrowRight size={16} />
  </Link>
</section>
      <div className="dashboard-bottom-grid">
        
        <div className="dashboard-column">
          <section className="card">
            <h2 className="section-title">
              Budget overview
            </h2>

            <div className="summary-row">
              <span>Salary received</span>

              <strong>
                {formatMoney(summary.totalIncome)}
              </strong>
            </div>

            <div className="summary-row">
              <span>Total spent</span>

              <strong>
                {formatMoney(summary.totalSpent)}
              </strong>
            </div>

            <div className="summary-row">
              <span>Unallocated money</span>

              <strong>
                {formatMoney(summary.unallocated)}
              </strong>
            </div>

            <div className="summary-divider" />

            <div className="summary-row">
              <span>Salary spent</span>

              <strong>
                {spentPercentage.toFixed(1)}%
              </strong>
            </div>

            <div className="allocation-progress">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    spentPercentage
                  )}%`,
                  background:
                    spentPercentage > 100
                      ? "var(--danger)"
                      : "var(--success)",
                }}
              />
            </div>
          </section>

          <section className="card">
            <div className="dashboard-section-header">
              <h2>Your envelopes</h2>

              <Link to="/envelopes">
                View all
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="dashboard-envelope-list">
              {summary.envelopes.map((envelope) => {
                const Icon =
                  envelopeIcons[envelope.type] || Wallet;

                const percentage =
                  envelope.allocatedAmount > 0
                    ? Math.max(
                        0,
                        Math.min(
                          100,
                          (
                            envelope.balance /
                            envelope.allocatedAmount
                          ) * 100
                        )
                      )
                    : 0;

                return (
                  <div
                    className="dashboard-envelope"
                    key={envelope.id}
                  >
                    <div className="dashboard-envelope-row">
                      <div className="dashboard-envelope-icon">
                        <Icon size={18} />
                      </div>

                      <div className="dashboard-envelope-name">
                        <strong>{envelope.name}</strong>

                        {envelope.isProtected && (
                          <span>Protected</span>
                        )}
                      </div>

                      <strong
                        className={
                          envelope.balance < 0
                            ? "text-danger"
                            : ""
                        }
                      >
                        {formatMoney(envelope.balance)}
                      </strong>
                    </div>

                    <div className="envelope-progress">
                      <div
                        style={{
                          width: `${percentage}%`,
                          background:
                            envelope.isProtected
                              ? "var(--success)"
                              : "#a58a70",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="dashboard-column">
          <section className="card">
            <div className="dashboard-section-header">
              <h2>Recent activity</h2>

              <Link to="/transactions">
                View all
                <ArrowRight size={15} />
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <p className="text-muted">
                No transactions recorded yet.
              </p>
            ) : (
              <div className="dashboard-activity">
                {recentTransactions.map((transaction) => {
                  const Icon =
                    transactionIcons[transaction.type] ||
                    ReceiptText;

                  const isIncome =
                    transaction.type === "income";

                  const isExpense =
                    transaction.type === "expense";

                  const envelopeName =
                    envelopeNames[transaction.envelopeId];

                  const title =
                    transaction.description ||
                    (
                      isIncome
                        ? "Salary received"
                        : isExpense
                        ? "Expense"
                        : "Envelope transfer"
                    );

                  return (
                    <div
                      className="dashboard-activity-row"
                      key={transaction.id}
                    >
                      <div className="transaction-icon">
                        <Icon size={19} />
                      </div>

                      <div className="dashboard-activity-info">
                        <strong>{title}</strong>

                        <p>
                          {envelopeName || "Income"}
                          {" · "}
                          {formatDate(transaction.date)}
                        </p>
                      </div>

                      <strong
                        className={`dashboard-activity-amount ${
                          isIncome ? "text-success" : ""
                        }`}
                      >
                        {isIncome
                          ? "+"
                          : isExpense
                          ? "−"
                          : ""}

                        {formatMoney(transaction.amount)}
                      </strong>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="dashboard-reminder">
            <div className="dashboard-reminder-icon">
              <Wallet size={24} />
            </div>

            <h3>Small expenses matter.</h3>

            <p>
              Financial discipline is built through
              the decisions you make every day.
              Record everything, even the smallest expense.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

export default Dashboard;