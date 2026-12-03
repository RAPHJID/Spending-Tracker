import { useState } from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useLiveQuery } from "dexie-react-hooks";

import {
  Wallet,
  Lock,
  Shield,
  ReceiptText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

import { db } from "../db/database";

import {
  getDashboardSummary,
  recordExpense,
  updateExpense,
} from "../services/financeService";

import {
  formatMoney,
  toMinorUnits,
  fromMinorUnits,
} from "../utils/money";

import { getToday } from "../utils/dates";

const envelopeIcons = {
  spending: Wallet,
  savings: Lock,
  emergency: Shield,
  obligation: ReceiptText,
};

function ExpenseForm({
  summary,
  original,
  initialDate,
}) {
  const navigate = useNavigate();

  const isEditing = Boolean(original);

  const [amount, setAmount] = useState(
    original
      ? String(fromMinorUnits(original.amount))
      : ""
  );

  const [envelopeId, setEnvelopeId] = useState(
    original?.envelopeId ?? null
  );

  const [description, setDescription] = useState(
    original?.description ?? ""
  );

 const [date, setDate] = useState(
  original?.date ?? initialDate ?? getToday()
);

  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedEnvelope = summary.envelopes.find(
    (envelope) => envelope.id === envelopeId
  );

  let expenseAmount = 0;

  try {
    expenseAmount = toMinorUnits(amount);
  } catch {
    expenseAmount = 0;
  }

  let availableBalance = selectedEnvelope?.balance ?? 0;

  if (
    original &&
    original.envelopeId === envelopeId
  ) {
    availableBalance += original.amount;
  }

  const remainingBalance =
    availableBalance - expenseAmount;

  const isOverspending =
    selectedEnvelope && remainingBalance < 0;

  function selectEnvelope(id) {
    setEnvelopeId(id);
    setConfirmed(false);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSaving(true);

    try {
      if (!selectedEnvelope) {
        throw new Error("Select an envelope.");
      }

      const expense = {
        envelopeId,
        amount,
        description,
        date,
        confirmProtected: confirmed,
      };

      if (isEditing) {
        await updateExpense({
          ...expense,
          transactionId: original.id,
        });
      } else {
        await recordExpense(expense);
      }

      navigate("/transactions");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="expense-layout"
      onSubmit={handleSubmit}
    >
      <div className="expense-main">
        <section className="card card-dark">
          <p className="card-label">Amount spent</p>

          <label
            className="salary-input-wrapper"
            htmlFor="expenseAmount"
          >
            <span>QAR</span>

            <input
              id="expenseAmount"
              className="salary-input"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value)
              }
              required
            />
          </label>
        </section>

        <section className="card">
          <h2 className="section-title">
            Choose an envelope
          </h2>

          <div className="expense-envelope-grid">
            {summary.envelopes.map((envelope) => {
              const Icon =
                envelopeIcons[envelope.type] || Wallet;

              const selected =
                envelope.id === envelopeId;

              const balance =
                envelope.balance +
                (
                  original?.envelopeId === envelope.id
                    ? original.amount
                    : 0
                );

              return (
                <button
                  key={envelope.id}
                  type="button"
                  aria-pressed={selected}
                  className={`expense-envelope-option ${
                    selected ? "selected" : ""
                  }`}
                  onClick={() =>
                    selectEnvelope(envelope.id)
                  }
                >
                  <div className="expense-option-top">
                    <Icon size={22} />

                    {selected && (
                      <CheckCircle2 size={18} />
                    )}
                  </div>

                  <strong>{envelope.name}</strong>

                  <span>
                    {formatMoney(balance)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="card">
          <h2 className="section-title">
            Expense details
          </h2>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="expenseDescription"
            >
              {selectedEnvelope?.isProtected
                ? "Withdrawal reason (required)"
                : "Description (optional)"}
            </label>

            <textarea
              id="expenseDescription"
              className="form-input"
              placeholder="What did you spend on?"
              rows={3}
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              required={Boolean(
                selectedEnvelope?.isProtected
              )}
            />
          </div>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="expenseDate"
            >
              Expense date
            </label>

            <input
              id="expenseDate"
              className="form-input"
              type="date"
              min={summary.cycle.startDate}
              max={
                summary.cycle.endDate < getToday()
                  ? summary.cycle.endDate
                  : getToday()
              }
              value={date}
              onChange={(event) =>
                setDate(event.target.value)
              }
              required
            />
          </div>
        </section>
      </div>

      <aside className="expense-summary">
        <section className="card">
          <h2 className="section-title">
            Expense summary
          </h2>

          <div className="summary-row">
            <span>Envelope</span>

            <strong>
              {selectedEnvelope?.name || "Not selected"}
            </strong>
          </div>

          <div className="summary-row">
            <span>Available balance</span>

            <strong>
              {formatMoney(availableBalance)}
            </strong>
          </div>

          <div className="summary-row">
            <span>Expense</span>

            <strong className="text-danger">
              −{formatMoney(expenseAmount)}
            </strong>
          </div>

          <div className="summary-divider" />

          <p className="card-label">
            Balance after expense
          </p>

          <h2
            className={`money-value allocation-total ${
              isOverspending ? "text-danger" : ""
            }`}
          >
            {formatMoney(remainingBalance)}
          </h2>

          {isOverspending && (
            <div className="protected-warning">
              <AlertTriangle size={21} />

              <div>
                <strong>Envelope overspending</strong>

                <p>
                  This expense exceeds your available
                  balance by{" "}
                  {formatMoney(Math.abs(remainingBalance))}.
                  You can still record it to keep your
                  financial records accurate.
                </p>
              </div>
            </div>
          )}

          {selectedEnvelope?.isProtected && (
            <div className="protected-warning">
              <Lock size={21} />

              <div>
                <strong>
                  Protected money withdrawal
                </strong>

                <p>
                  This withdrawal will be recorded
                  in your financial history.
                </p>

                <label className="confirmation-label">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) =>
                      setConfirmed(event.target.checked)
                    }
                    required
                  />

                  I confirm this withdrawal.
                </label>
              </div>
            </div>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="btn btn-primary btn-block"
            type="submit"
            disabled={
              saving ||
              !selectedEnvelope ||
              expenseAmount <= 0 ||
              (
                selectedEnvelope?.isProtected &&
                (!confirmed || !description.trim())
              )
            }
          >
            {saving
              ? "Saving..."
              : isEditing
              ? "Save changes"
              : "Save expense"}

            {!saving && <ArrowRight size={18} />}
          </button>

          {isEditing && (
            <Link
              to="/transactions"
              className="btn btn-outline btn-block expense-cancel"
            >
              Cancel editing
            </Link>
          )}
        </section>
      </aside>
    </form>
  );
}

function RecordExpense() {
  const [searchParams] = useSearchParams();

  const editId = searchParams.get("edit");
  const requestedDate = searchParams.get("date");
  const isEditing = editId !== null;

  const summary = useLiveQuery(
    getDashboardSummary,
    []
  );

  const original = useLiveQuery(
    async () => {
      if (!isEditing) return null;

      const transaction = await db.transactions.get(
        Number(editId)
      );

      return transaction?.type === "expense"
        ? transaction
        : null;
    },
    [editId, isEditing]
  );

  if (
    summary === undefined ||
    original === undefined
  ) {
    return <p className="text-muted">Loading...</p>;
  }

  if (!summary) {
    return (
      <section className="card empty-state">
        <div className="empty-state-icon">
          <Wallet size={32} />
        </div>

        <h2>No active budget cycle.</h2>

        <p>
          Record your salary and create envelopes
          before recording expenses.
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

  if (
    isEditing &&
    (!original || original.cycleId !== summary.cycle.id)
  ) {
    return (
      <section className="card empty-state">
        <h2>Expense unavailable.</h2>

        <p>
          This expense does not exist or belongs
          to another budget cycle.
        </p>

        <Link
          to="/transactions"
          className="btn btn-primary"
        >
          Back to transactions
        </Link>
      </section>
    );
  }

  return (
    <>
      <header className="page-header">
        {isEditing && (
          <Link
            to="/transactions"
            className="back-link"
          >
            <ArrowLeft size={16} />
            Transactions
          </Link>
        )}

        <p className="page-eyebrow">
          Stay accountable
        </p>

        <h1 className="page-title">
          {isEditing
            ? "Edit expense"
            : "Record expense"}
        </h1>

        <p className="page-description">
          {isEditing
            ? "Correct your financial record."
            : "No expense is too small to count."}
        </p>
      </header>

      <ExpenseForm
  key={editId ?? requestedDate ?? "new"}
  summary={summary}
  original={original}
  initialDate={
    requestedDate &&
    requestedDate >= summary.cycle.startDate &&
    requestedDate <= summary.cycle.endDate &&
    requestedDate <= getToday()
      ? requestedDate
      : getToday()
  }
/>
    </>
  );
}

export default RecordExpense;