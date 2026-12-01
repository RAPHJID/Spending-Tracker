import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";

import {
  ReceiptText,
  Banknote,
  ArrowLeftRight,
  Search,
  Pencil,
  Trash2,
  Plus,
  X,
  Lock,
  AlertTriangle,
} from "lucide-react";

import {
  getActiveCycle,
  getEnvelopes,
  getTransactions,
  deleteExpense,
} from "../services/financeService";

import { formatMoney } from "../utils/money";
import { formatDate } from "../utils/dates";

const filters = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfers" },
];

const transactionIcons = {
  income: Banknote,
  expense: ReceiptText,
  transfer: ArrowLeftRight,
};

function Transactions() {
  const data = useLiveQuery(async () => {
    const cycle = await getActiveCycle();

    if (!cycle) return null;

    const [transactions, envelopes] =
      await Promise.all([
        getTransactions(cycle.id),
        getEnvelopes(cycle.id),
      ]);

    return {
      cycle,
      transactions,
      envelopes,
    };
  }, []);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [envelopeFilter, setEnvelopeFilter] =
    useState("all");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selectedExpense, setSelectedExpense] =
    useState(null);

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  function openDeleteDialog(transaction) {
    setError("");
    setSelectedExpense(transaction);
  }

  function closeDeleteDialog() {
    if (deleting) return;

    setSelectedExpense(null);
    setError("");
  }

  async function handleDelete() {
    if (!selectedExpense || deleting) return;

    setDeleting(true);
    setError("");

    try {
      await deleteExpense(selectedExpense.id);
      setSelectedExpense(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  function clearFilters() {
    setFilter("all");
    setSearch("");
    setEnvelopeFilter("all");
    setDateFrom("");
    setDateTo("");
  }

  if (data === undefined) {
    return (
      <p className="text-muted">
        Loading transactions...
      </p>
    );
  }

  if (!data) {
    return (
      <section className="card empty-state">
        <div className="empty-state-icon">
          <ReceiptText size={32} />
        </div>

        <h2>No active budget cycle.</h2>

        <p>
          Your transactions will appear here
          once you start a budget cycle.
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

  const { transactions, envelopes } = data;

  const envelopeNames = Object.fromEntries(
    envelopes.map((envelope) => [
      envelope.id,
      envelope.name,
    ])
  );

  function getEnvelopeName(id) {
    return envelopeNames[id] || "Unknown envelope";
  }

  function getTransactionTitle(transaction) {
    if (transaction.description) {
      return transaction.description;
    }

    if (transaction.type === "income") {
      return "Salary received";
    }

    if (transaction.type === "transfer") {
      return "Envelope transfer";
    }

    return `${getEnvelopeName(
      transaction.envelopeId
    )} expense`;
  }

  function getTransactionSubtitle(transaction) {
    if (transaction.type === "income") {
      return "Income";
    }

    if (transaction.type === "transfer") {
      return `${getEnvelopeName(
        transaction.envelopeId
      )} → ${getEnvelopeName(
        transaction.toEnvelopeId
      )}`;
    }

    return getEnvelopeName(transaction.envelopeId);
  }

  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const totalSpent = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const filteredTransactions = transactions.filter(
    (transaction) => {
      const matchesType =
        filter === "all" ||
        transaction.type === filter;

      const matchesEnvelope =
        envelopeFilter === "all" ||
        transaction.envelopeId === Number(envelopeFilter) ||
        transaction.toEnvelopeId === Number(envelopeFilter);

      const searchableText = [
        getTransactionTitle(transaction),
        getTransactionSubtitle(transaction),
        transaction.type,
        formatMoney(transaction.amount),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(
        search.trim().toLowerCase()
      );

      const matchesDateFrom =
        !dateFrom || transaction.date >= dateFrom;

      const matchesDateTo =
        !dateTo || transaction.date <= dateTo;

      return (
        matchesType &&
        matchesEnvelope &&
        matchesSearch &&
        matchesDateFrom &&
        matchesDateTo
      );
    }
  );

  const groupedTransactions = filteredTransactions.reduce(
    (groups, transaction) => {
      if (!groups[transaction.date]) {
        groups[transaction.date] = [];
      }

      groups[transaction.date].push(transaction);

      return groups;
    },
    {}
  );

  const sortedDates = Object.keys(
    groupedTransactions
  ).sort((a, b) => b.localeCompare(a));

  return (
    <>
      <header className="page-header transaction-header">
        <div>
          <p className="page-eyebrow">
            Every cent accounted for
          </p>

          <h1 className="page-title">
            Transactions
          </h1>

          <p className="page-description">
            A complete history of your financial activity.
          </p>
        </div>

        <Link
          to="/record"
          className="btn btn-primary"
        >
          <Plus size={18} />
          Record expense
        </Link>
      </header>

      <div className="card-grid transaction-totals">
        <section className="card card-dark">
          <p className="card-label">
            Total income this cycle
          </p>

          <h2 className="money-value transaction-total-value">
            {formatMoney(totalIncome)}
          </h2>
        </section>

        <section className="card">
          <p className="card-label">
            Total spent this cycle
          </p>

          <h2 className="money-value transaction-total-value">
            {formatMoney(totalSpent)}
          </h2>
        </section>
      </div>

      <section className="card transaction-filters">
        <div className="transaction-search">
          <Search size={19} />

          <input
            className="form-input"
            type="search"
            placeholder="Search transactions..."
            aria-label="Search transactions"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div className="filter-tabs">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              className={`filter-tab ${
                filter === item.value ? "active" : ""
              }`}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="transaction-filter-grid">
          <div className="form-group">
            <label
              className="form-label"
              htmlFor="filterEnvelope"
            >
              Envelope
            </label>

            <select
              id="filterEnvelope"
              className="form-input"
              value={envelopeFilter}
              onChange={(event) =>
                setEnvelopeFilter(event.target.value)
              }
            >
              <option value="all">
                All envelopes
              </option>

              {envelopes.map((envelope) => (
                <option
                  key={envelope.id}
                  value={envelope.id}
                >
                  {envelope.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="filterDateFrom"
            >
              From
            </label>

            <input
              id="filterDateFrom"
              className="form-input"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) =>
                setDateFrom(event.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="filterDateTo"
            >
              To
            </label>

            <input
              id="filterDateTo"
              className="form-input"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) =>
                setDateTo(event.target.value)
              }
            />
          </div>
        </div>

        <div className="filter-footer">
          <span>
            {filteredTransactions.length} transactions
          </span>

          <button
            type="button"
            className="clear-filters-button"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </div>
      </section>

      {sortedDates.length === 0 ? (
        <section className="card empty-state">
          <div className="empty-state-icon">
            <ReceiptText size={32} />
          </div>

          <h2>No matching transactions.</h2>

          <p>
            Try changing your filters or record
            a new expense.
          </p>

          <button
            className="btn btn-outline"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </section>
      ) : (
        <div className="transaction-groups">
          {sortedDates.map((date) => (
            <section
              className="transaction-group"
              key={date}
            >
              <h2 className="transaction-date">
                {formatDate(date)}
              </h2>

              <div className="card transaction-list">
                {groupedTransactions[date].map(
                  (transaction) => {
                    const Icon =
                      transactionIcons[transaction.type] ||
                      ReceiptText;

                    const isExpense =
                      transaction.type === "expense";

                    const isIncome =
                      transaction.type === "income";

                    return (
                      <article
                        className="transaction-row"
                        key={transaction.id}
                      >
                        <div
                          className={`transaction-icon ${
                            isIncome
                              ? "transaction-icon-income"
                              : ""
                          }`}
                        >
                          <Icon size={21} />
                        </div>

                        <div className="transaction-info">
                          <h3>
                            {getTransactionTitle(transaction)}
                          </h3>

                          <p>
                            {getTransactionSubtitle(transaction)}
                          </p>

                          {transaction.protectedWithdrawal && (
                            <span className="transaction-tag">
                              <Lock size={12} />
                              Protected withdrawal
                            </span>
                          )}

                          {transaction.updatedAt && (
                            <span className="transaction-edited">
                              Edited
                            </span>
                          )}
                        </div>

                        <div className="transaction-amount-area">
                          <strong
                            className={`transaction-amount ${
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

                          {isExpense && (
                            <div className="transaction-actions">
                              <Link
                                to={`/record?edit=${transaction.id}`}
                                className="transaction-action"
                                aria-label="Edit expense"
                                title="Edit expense"
                              >
                                <Pencil size={15} />
                              </Link>

                              <button
                                type="button"
                                className="transaction-action danger"
                                aria-label="Delete expense"
                                title="Delete expense"
                                onClick={() =>
                                  openDeleteDialog(transaction)
                                }
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  }
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {selectedExpense && (
        <div className="modal-overlay">
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-expense-title"
          >
            <div className="modal-header">
              <h2 id="delete-expense-title">
                Delete expense?
              </h2>

              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                onClick={closeDeleteDialog}
                disabled={deleting}
              >
                <X size={20} />
              </button>
            </div>

            <div className="delete-expense-preview">
              <p className="card-label">
                {getTransactionTitle(selectedExpense)}
              </p>

              <h2 className="money-value">
                {formatMoney(selectedExpense.amount)}
              </h2>

              <p className="text-muted">
                {getEnvelopeName(
                  selectedExpense.envelopeId
                )}{" "}
                · {formatDate(selectedExpense.date)}
              </p>
            </div>

            <div className="protected-warning">
              <AlertTriangle size={21} />

              <div>
                <strong>
                  This action cannot be undone.
                </strong>

                <p>
                  The expense will be permanently removed
                  and its amount restored to the original
                  envelope balance.
                </p>
              </div>
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="delete-dialog-actions">
              <button
                className="btn btn-outline"
                type="button"
                onClick={closeDeleteDialog}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                className="btn btn-danger"
                type="button"
                onClick={handleDelete}
                disabled={deleting}
              >
                <Trash2 size={17} />

                {deleting
                  ? "Deleting..."
                  : "Delete expense"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default Transactions;