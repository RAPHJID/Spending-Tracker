import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";

import {
  Wallet,
  Plus,
  Lock,
  Shield,
  ReceiptText,
  ArrowLeftRight,
  X,
  AlertTriangle,
} from "lucide-react";

import {
  getDashboardSummary,
  createEnvelope,
  transferMoney,
} from "../services/financeService";

import { formatMoney } from "../utils/money";

const envelopeIcons = {
  spending: Wallet,
  savings: Lock,
  emergency: Shield,
  obligation: ReceiptText,
};

const envelopeLabels = {
  spending: "Daily spending",
  savings: "Protected savings",
  emergency: "Emergency",
  obligation: "Obligations",
};

function Envelopes() {
  const summary = useLiveQuery(getDashboardSummary, []);

  const [mode, setMode] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("spending");

  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  function openForm(formMode) {
    setMode(formMode);
    setError("");
    setName("");
    setAmount("");
    setType("spending");
    setFromId("");
    setToId("");
    setReason("");
    setConfirmed(false);
  }

  function closeForm() {
    if (!saving) {
      setMode(null);
      setError("");
    }
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      await createEnvelope({
        cycleId: summary.cycle.id,
        name,
        amount,
        type,
      });

      setMode(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleTransfer(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      await transferMoney({
        fromEnvelopeId: Number(fromId),
        toEnvelopeId: Number(toId),
        amount,
        description: reason,
        confirmProtected: confirmed,
      });

      setMode(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (summary === undefined) {
    return <p className="text-muted">Loading envelopes...</p>;
  }

  if (!summary) {
    return (
      <>
        <header className="page-header">
          <p className="page-eyebrow">Budget management</p>
          <h1 className="page-title">Envelopes</h1>
        </header>

        <section className="card empty-state">
          <div className="empty-state-icon">
            <Wallet size={32} />
          </div>

          <h2>Your money needs a home.</h2>

          <p>
            Start a budget cycle to create your
            spending envelopes.
          </p>

          <Link
            to="/payday"
            className="btn btn-primary"
          >
            Start budget cycle
          </Link>
        </section>
      </>
    );
  }

  const selectedSource = summary.envelopes.find(
    (envelope) => envelope.id === Number(fromId)
  );

  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">Budget management</p>

        <h1 className="page-title">Envelopes</h1>

        <p className="page-description">
          Every riyal has a home.
        </p>
      </header>

      <section className="card card-dark envelope-overview">
        <p className="card-label">Total remaining</p>

        <h2 className="money-value overview-balance">
          {formatMoney(summary.totalRemaining)}
        </h2>

        <div className="envelope-overview-details">
          <div>
            <p className="card-label">Available spending</p>

            <strong>
              {formatMoney(summary.spendingBalance)}
            </strong>
          </div>

          <div>
            <p className="card-label">Protected savings</p>

            <strong>
              {formatMoney(summary.savingsBalance)}
            </strong>
          </div>

          <div>
            <p className="card-label">Unallocated</p>

            <strong>
              {formatMoney(summary.unallocated)}
            </strong>
          </div>
        </div>
      </section>

      <div className="envelope-toolbar">
        <button
          className="btn btn-primary"
          onClick={() => openForm("create")}
          disabled={summary.unallocated <= 0}
        >
          <Plus size={18} />
          Add envelope
        </button>

        <button
          className="btn btn-outline"
          onClick={() => openForm("transfer")}
          disabled={summary.envelopes.length < 2}
        >
          <ArrowLeftRight size={18} />
          Transfer
        </button>
      </div>

      {summary.unallocated <= 0 && (
        <p className="allocation-hint">
          All salary funds have been allocated.
        </p>
      )}

      <div className="envelope-grid">
        {summary.envelopes.map((envelope) => {
          const Icon =
            envelopeIcons[envelope.type] || Wallet;

          const percentage =
            envelope.allocatedAmount > 0
              ? Math.max(
                  0,
                  Math.min(
                    100,
                    (envelope.balance /
                      envelope.allocatedAmount) *
                      100
                  )
                )
              : 0;

          return (
            <section
              className={`card envelope-card ${
                envelope.isProtected
                  ? "protected-envelope"
                  : ""
              }`}
              key={envelope.id}
            >
              <div className="envelope-card-header">
                <div className="envelope-icon">
                  <Icon size={23} />
                </div>

                <div className="envelope-card-name">
                  <h3>{envelope.name}</h3>

                  <p>
                    {envelopeLabels[envelope.type]}
                  </p>
                </div>

                {envelope.isProtected && (
                  <Lock size={17} />
                )}
              </div>

              <h2
                className={`money-value envelope-balance ${
                  envelope.balance < 0
                    ? "text-danger"
                    : ""
                }`}
              >
                {formatMoney(envelope.balance)}
              </h2>

              <div className="envelope-progress">
                <div
                  style={{
                    width: `${percentage}%`,
                    background: envelope.isProtected
                      ? "var(--success)"
                      : "#a58a70",
                  }}
                />
              </div>

              <div className="envelope-card-footer">
                <span>
                  Allocated:{" "}
                  {formatMoney(envelope.allocatedAmount)}
                </span>

                <span>
                  {Math.round(percentage)}% left
                </span>
              </div>

              {envelope.balance < 0 && (
                <p className="envelope-warning">
                  <AlertTriangle size={15} />
                  Envelope overspent
                </p>
              )}
            </section>
          );
        })}
      </div>

      {mode && (
        <div className="modal-overlay">
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="envelope-modal-title"
          >
            <div className="modal-header">
              <h2 id="envelope-modal-title">
                {mode === "create"
                  ? "New envelope"
                  : "Transfer money"}
              </h2>

              <button
                type="button"
                className="icon-button"
                aria-label="Close"
                disabled={saving}
                onClick={closeForm}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={
                mode === "create"
                  ? handleCreate
                  : handleTransfer
              }
            >
              {mode === "create" ? (
                <>
                  <p className="allocation-hint">
                    Available to allocate:{" "}
                    {formatMoney(summary.unallocated)}
                  </p>

                  <div className="form-group">
                    <label
                      className="form-label"
                      htmlFor="envelopeName"
                    >
                      Envelope name
                    </label>

                    <input
                      id="envelopeName"
                      className="form-input"
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      placeholder="e.g. Transport"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label
                      className="form-label"
                      htmlFor="envelopeType"
                    >
                      Type
                    </label>

                    <select
                      id="envelopeType"
                      className="form-input"
                      value={type}
                      onChange={(event) =>
                        setType(event.target.value)
                      }
                    >
                      {Object.entries(envelopeLabels).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label
                      className="form-label"
                      htmlFor="transferFrom"
                    >
                      Transfer from
                    </label>

                    <select
                      id="transferFrom"
                      className="form-input"
                      value={fromId}
                      onChange={(event) => {
                        setFromId(event.target.value);
                        setConfirmed(false);
                      }}
                      required
                    >
                      <option value="">Select envelope</option>

                      {summary.envelopes.map((envelope) => (
                        <option
                          key={envelope.id}
                          value={envelope.id}
                        >
                          {envelope.name} —{" "}
                          {formatMoney(envelope.balance)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label
                      className="form-label"
                      htmlFor="transferTo"
                    >
                      Transfer to
                    </label>

                    <select
                      id="transferTo"
                      className="form-input"
                      value={toId}
                      onChange={(event) =>
                        setToId(event.target.value)
                      }
                      required
                    >
                      <option value="">Select envelope</option>

                      {summary.envelopes
                        .filter(
                          (envelope) =>
                            envelope.id !== Number(fromId)
                        )
                        .map((envelope) => (
                          <option
                            key={envelope.id}
                            value={envelope.id}
                          >
                            {envelope.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              )}

              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor="envelopeAmount"
                >
                  Amount (QAR)
                </label>

                <input
                  id="envelopeAmount"
                  className="form-input"
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  placeholder="0.00"
                  required
                />
              </div>

              {mode === "transfer" && (
                <div className="form-group">
                  <label
                    className="form-label"
                    htmlFor="transferReason"
                  >
                    {selectedSource?.isProtected
                      ? "Withdrawal reason (required)"
                      : "Description (optional)"}
                  </label>

                  <textarea
                    id="transferReason"
                    className="form-input"
                    rows={3}
                    value={reason}
                    onChange={(event) =>
                      setReason(event.target.value)
                    }
                    required={Boolean(
                      selectedSource?.isProtected
                    )}
                  />
                </div>
              )}

              {mode === "transfer" &&
                selectedSource?.isProtected && (
                  <div className="protected-warning">
                    <AlertTriangle size={21} />

                    <div>
                      <strong>
                        You are withdrawing protected money.
                      </strong>

                      <p>
                        This transfer will be recorded in
                        your savings withdrawal history.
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
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : mode === "create"
                  ? "Create envelope"
                  : "Confirm transfer"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

export default Envelopes;