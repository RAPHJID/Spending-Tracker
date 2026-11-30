import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";

import {
  Plus,
  Trash2,
  ArrowRight,
  Lock,
  CheckCircle2,
  Banknote,
} from "lucide-react";

import {
  createCompleteBudget,
  getActiveCycle,
} from "../services/financeService";

import {
  toMinorUnits,
  formatMoney,
} from "../utils/money";

import {
  getToday,
  getNextPayday,
  formatDate,
} from "../utils/dates";

const initialEnvelopes = [
  { id: 1, name: "Food", amount: "", type: "spending" },
  {
    id: 2,
    name: "Daily expenses",
    amount: "",
    type: "spending",
  },
  { id: 3, name: "Savings", amount: "", type: "savings" },
  {
    id: 4,
    name: "Emergency",
    amount: "",
    type: "emergency",
  },
  {
    id: 5,
    name: "Obligations",
    amount: "",
    type: "obligation",
  },
];

function safeAmount(value) {
  try {
    return toMinorUnits(value);
  } catch {
    return 0;
  }
}

function Payday() {
  const navigate = useNavigate();

  const activeCycle = useLiveQuery(
    async () => (await getActiveCycle()) ?? null,
    []
  );

  const [salary, setSalary] = useState("");
  const [startDate, setStartDate] = useState(getToday());
  const [nextPayday, setNextPayday] = useState(
    getNextPayday(getToday())
  );

  const [envelopes, setEnvelopes] =
    useState(initialEnvelopes);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const salaryAmount = safeAmount(salary);

  const totalAllocated = envelopes.reduce(
    (total, envelope) =>
      total + safeAmount(envelope.amount),
    0
  );

  const unallocated = salaryAmount - totalAllocated;

  const allocationPercentage =
    salaryAmount > 0
      ? Math.min(
          100,
          (totalAllocated / salaryAmount) * 100
        )
      : 0;

  function updateEnvelope(id, field, value) {
    setEnvelopes((previous) =>
      previous.map((envelope) =>
        envelope.id === id
          ? { ...envelope, [field]: value }
          : envelope
      )
    );
  }

  function addEnvelope() {
    setEnvelopes((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        name: "",
        amount: "",
        type: "spending",
      },
    ]);
  }

  function removeEnvelope(id) {
    setEnvelopes((previous) =>
      previous.filter((envelope) => envelope.id !== id)
    );
  }

  function handleStartDate(value) {
    setStartDate(value);

    if (value) {
      setNextPayday(getNextPayday(value));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      // Blank or zero-value envelopes are optional.
      const validEnvelopes = envelopes.filter(
        (envelope) =>
          envelope.amount.trim() !== "" &&
          toMinorUnits(envelope.amount) > 0
      );

      await createCompleteBudget({
        salary,
        startDate,
        nextPayday,
        envelopes: validEnvelopes,
      });

      navigate("/envelopes");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (activeCycle === undefined) {
    return <p className="text-muted">Loading budget...</p>;
  }

  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">A fresh start</p>

        <h1 className="page-title">Payday ritual</h1>

        <p className="page-description">
          Give every riyal a purpose before spending it.
        </p>
      </header>

      {activeCycle ? (
        <section className="card empty-state">
          <div className="empty-state-icon">
            <CheckCircle2 size={34} />
          </div>

          <h2>Your budget is already active.</h2>

          <p>
            Your current cycle runs from{" "}
            {formatDate(activeCycle.startDate)} to{" "}
            {formatDate(activeCycle.endDate)}.
          </p>

          <Link
            to="/envelopes"
            className="btn btn-primary"
          >
            View envelopes
            <ArrowRight size={18} />
          </Link>
        </section>
      ) : (
        <form
          className="payday-layout"
          onSubmit={handleSubmit}
        >
          <div className="payday-main">
            <section className="card card-dark">
              <div className="section-heading">
                <Banknote size={22} />
                <h2>Salary received</h2>
              </div>

              <label
                className="salary-input-wrapper"
                htmlFor="salary"
              >
                <span>QAR</span>

                <input
                  id="salary"
                  className="salary-input"
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={salary}
                  onChange={(event) =>
                    setSalary(event.target.value)
                  }
                  required
                />
              </label>

              <div className="card-grid">
                <div className="form-group">
                  <label
                    className="form-label"
                    htmlFor="startDate"
                  >
                    Payday
                  </label>

                  <input
                    id="startDate"
                    className="form-input"
                    type="date"
                    value={startDate}
                    max={getToday()}
                    onChange={(event) =>
                      handleStartDate(event.target.value)
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label"
                    htmlFor="nextPayday"
                  >
                    Next payday
                  </label>

                  <input
                    id="nextPayday"
                    className="form-input"
                    type="date"
                    value={nextPayday}
                    onChange={(event) =>
                      setNextPayday(event.target.value)
                    }
                    required
                  />
                </div>
              </div>
            </section>

            <section className="card">
              <h2 className="section-title">
                Allocate your money
              </h2>

              <p className="text-muted allocation-description">
                Create envelopes for the things that
                matter to you.
              </p>

              <div className="allocation-list">
                {envelopes.map((envelope) => (
                  <div
                    className="allocation-row"
                    key={envelope.id}
                  >
                    <div className="allocation-name">
                      <input
                        className="form-input"
                        placeholder="Envelope name"
                        aria-label="Envelope name"
                        value={envelope.name}
                        onChange={(event) =>
                          updateEnvelope(
                            envelope.id,
                            "name",
                            event.target.value
                          )
                        }
                      />

                      <select
                        className="allocation-type"
                        aria-label="Envelope type"
                        value={envelope.type}
                        onChange={(event) =>
                          updateEnvelope(
                            envelope.id,
                            "type",
                            event.target.value
                          )
                        }
                      >
                        <option value="spending">
                          Daily spending
                        </option>

                        <option value="savings">
                          Protected savings
                        </option>

                        <option value="emergency">
                          Emergency
                        </option>

                        <option value="obligation">
                          Obligations
                        </option>
                      </select>
                    </div>

                    <div className="allocation-amount">
                      <span>QAR</span>

                      <input
                        className="form-input"
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        aria-label={`${envelope.name} allocation`}
                        value={envelope.amount}
                        onChange={(event) =>
                          updateEnvelope(
                            envelope.id,
                            "amount",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <button
                      type="button"
                      className="delete-icon-button"
                      aria-label={`Remove ${envelope.name}`}
                      onClick={() =>
                        removeEnvelope(envelope.id)
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-outline btn-block"
                onClick={addEnvelope}
              >
                <Plus size={18} />
                Add custom envelope
              </button>
            </section>
          </div>

          <aside className="payday-summary">
            <section className="card">
              <h2 className="section-title">
                Allocation summary
              </h2>

              <div className="summary-row">
                <span>Salary</span>
                <strong>{formatMoney(salaryAmount)}</strong>
              </div>

              <div className="summary-row">
                <span>Allocated</span>
                <strong>
                  {formatMoney(totalAllocated)}
                </strong>
              </div>

              <div className="allocation-progress">
                <div
                  style={{
                    width: `${allocationPercentage}%`,
                    background:
                      unallocated < 0
                        ? "var(--danger)"
                        : "var(--lime)",
                  }}
                />
              </div>

              <div className="summary-divider" />

              <p className="card-label">
                Unallocated money
              </p>

              <h2
                className={`money-value allocation-total ${
                  unallocated < 0 ? "text-danger" : ""
                }`}
              >
                {formatMoney(unallocated)}
              </h2>

              {unallocated < 0 && (
                <p className="form-error">
                  You have allocated more than your salary.
                </p>
              )}

              {unallocated > 0 && (
                <p className="allocation-hint">
                  You can allocate the remaining money later.
                </p>
              )}

              {salaryAmount > 0 && unallocated === 0 && (
                <p className="allocation-success">
                  <CheckCircle2 size={17} />
                  Every riyal has a purpose.
                </p>
              )}

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={
                  saving ||
                  salaryAmount <= 0 ||
                  totalAllocated <= 0 ||
                  unallocated < 0
                }
              >
                {saving
                  ? "Creating budget..."
                  : "Start my budget cycle"}

                {!saving && <ArrowRight size={18} />}
              </button>
            </section>

            <div className="budget-tip">
              <Lock size={21} />

              <div>
                <strong>Protect your future.</strong>

                <p>
                  Savings envelopes require confirmation
                  and a reason before money can be withdrawn.
                </p>
              </div>
            </div>
          </aside>
        </form>
      )}
    </>
  );
}

export default Payday;