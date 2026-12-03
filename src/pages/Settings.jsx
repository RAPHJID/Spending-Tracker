import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";

import {
  Banknote,
  ShieldCheck,
  Database,
  Smartphone,
  ChevronRight,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  X,
  HardDrive,
} from "lucide-react";

import {
  getStorageInfo,
  exportBackup,
  readBackupFile,
  restoreBackup,
  resetAllData,
} from "../services/backupService";

function Settings() {
  const storage = useLiveQuery(
    getStorageInfo,
    []
  );

  const fileInput = useRef(null);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [modal, setModal] = useState(null);
  const [backup, setBackup] = useState(null);

  const [confirmation, setConfirmation] =
    useState("");

  function clearMessages() {
    setMessage("");
    setError("");
  }

  function closeModal() {
    if (busy) return;

    setModal(null);
    setBackup(null);
    setConfirmation("");
    setError("");
  }

  async function handleExport() {
    if (busy) return;

    clearMessages();
    setBusy(true);

    try {
      await exportBackup();

      setMessage(
        "Backup download started. Keep the file somewhere safe."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || busy) return;

    clearMessages();
    setBusy(true);

    try {
      const validatedBackup =
        await readBackupFile(file);

      setBackup(validatedBackup);
      setConfirmation("");
      setModal("restore");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore() {
    if (
      busy ||
      !backup ||
      confirmation !== "RESTORE"
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await restoreBackup(backup);

      setModal(null);
      setBackup(null);
      setConfirmation("");

      setMessage(
        "Your financial records have been restored successfully."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function openResetModal() {
    clearMessages();
    setConfirmation("");
    setModal("reset");
  }

  async function handleReset() {
    if (busy || confirmation !== "RESET") {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await resetAllData(confirmation);

      setModal(null);
      setConfirmation("");

      setMessage(
        "All financial records have been removed. You can now start a new budget cycle."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function formatTimestamp(value) {
    if (!value) return "Never";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Unknown";
    }

    return date.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">
          Make it yours
        </p>

        <h1 className="page-title">
          Settings
        </h1>

        <p className="page-description">
          Manage your financial workspace.
        </p>
      </header>

      {message && (
        <div
          className="settings-success"
          role="status"
        >
          <CheckCircle2 size={22} />
          <p>{message}</p>
        </div>
      )}

      {error && !modal && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="settings-layout">
        <section className="card">
          <h2 className="section-title">
            Budget
          </h2>

          <Link
            to="/payday"
            className="settings-row"
          >
            <Banknote size={22} />

            <div className="settings-row-content">
              <strong>Budget cycle</strong>

              <p>
                Manage your salary and allocations.
              </p>
            </div>

            <ChevronRight size={18} />
          </Link>

          <div className="settings-row">
            <ShieldCheck size={22} />

            <div className="settings-row-content">
              <strong>Currency</strong>

              <p>Qatari Riyal (QAR)</p>
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="section-title">
            Data management
          </h2>

          <button
            type="button"
            className="settings-row settings-action"
            onClick={handleExport}
            disabled={busy}
          >
            <div className="settings-action-icon">
              <Download size={21} />
            </div>

            <div className="settings-row-content">
              <strong>Export backup</strong>

              <p>
                Download all your financial records.
              </p>
            </div>

            <ChevronRight size={18} />
          </button>

          <button
            type="button"
            className="settings-row settings-action"
            onClick={() =>
              fileInput.current?.click()
            }
            disabled={busy}
          >
            <div className="settings-action-icon">
              <Upload size={21} />
            </div>

            <div className="settings-row-content">
              <strong>Restore backup</strong>

              <p>
                Recover records from a Margin JSON file.
              </p>
            </div>

            <ChevronRight size={18} />
          </button>

          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            hidden
          />

          <div className="settings-row">
            <div className="settings-action-icon">
              <HardDrive size={21} />
            </div>

            <div className="settings-row-content">
              <strong>Last backup export</strong>

              <p>
                {formatTimestamp(
                  storage?.lastBackup
                )}
              </p>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="settings-section-heading">
            <Database size={22} />

            <h2 className="section-title">
              Storage information
            </h2>
          </div>

          <p className="settings-description">
            Your financial records are stored locally
            on this device.
          </p>

          {storage === undefined ? (
            <p className="text-muted">
              Loading storage information...
            </p>
          ) : (
            <div className="storage-grid">
              <div className="storage-stat">
                <strong>
                  {storage.budgetCycles}
                </strong>

                <span>Budget cycles</span>
              </div>

              <div className="storage-stat">
                <strong>
                  {storage.envelopes}
                </strong>

                <span>Envelopes</span>
              </div>

              <div className="storage-stat">
                <strong>
                  {storage.transactions}
                </strong>

                <span>Transactions</span>
              </div>

              <div className="storage-stat">
                <strong>
                  {storage.dailyCheckIns}
                </strong>

                <span>Daily check-ins</span>
              </div>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="section-title">
            Application
          </h2>

          <div className="settings-row">
            <Database size={22} />

            <div className="settings-row-content">
              <strong>Storage</strong>

              <p>Local IndexedDB database</p>
            </div>
          </div>

          <div className="settings-row">
            <Smartphone size={22} />

            <div className="settings-row-content">
              <strong>Version</strong>

              <p>Margin MVP 0.1.0</p>
            </div>
          </div>
        </section>

        <section className="card settings-danger-zone">
          <h2 className="section-title text-danger">
            Danger zone
          </h2>

          <button
            type="button"
            className="settings-row settings-action"
            onClick={openResetModal}
            disabled={busy}
          >
            <div className="settings-action-icon danger">
              <Trash2 size={21} />
            </div>

            <div className="settings-row-content">
              <strong className="text-danger">
                Reset all data
              </strong>

              <p>
                Permanently remove all financial records.
              </p>
            </div>

            <ChevronRight
              size={18}
              className="text-danger"
            />
          </button>
        </section>

        <section className="card card-dark settings-privacy">
          <ShieldCheck
            size={28}
            className="settings-privacy-icon"
          />

          <h2>Your money. Your data.</h2>

          <p>
            Margin stores your financial records on
            this device. Export regular backups to
            protect yourself against browser data
            loss or device failure.
          </p>

          <p>
            Backup files are not encrypted.
            Keep them somewhere private and secure.
          </p>
        </section>
      </div>

      {modal && (
        <div className="modal-overlay">
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="data-modal-title"
          >
            <div className="modal-header">
              <h2 id="data-modal-title">
                {modal === "reset"
                  ? "Reset all data?"
                  : "Restore backup?"}
              </h2>

              <button
                type="button"
                className="icon-button"
                onClick={closeModal}
                aria-label="Close"
                disabled={busy}
              >
                <X size={20} />
              </button>
            </div>

            <div className="protected-warning">
              <AlertTriangle size={24} />

              <div>
                <strong>
                  This action cannot be undone.
                </strong>

                <p>
                  {modal === "reset"
                    ? "All budget cycles, envelopes, transactions, check-ins and settings will be permanently deleted."
                    : "Your existing financial records will be replaced by the selected backup."}
                </p>
              </div>
            </div>

            {modal === "restore" && backup && (
              <div className="backup-preview">
                <p className="card-label">
                  Backup created
                </p>

                <strong>
                  {formatTimestamp(
                    backup.exportedAt
                  )}
                </strong>

                <div className="summary-divider" />

                <div className="summary-row">
                  <span>Budget cycles</span>

                  <strong>
                    {backup.data.budgetCycles.length}
                  </strong>
                </div>

                <div className="summary-row">
                  <span>Envelopes</span>

                  <strong>
                    {backup.data.envelopes.length}
                  </strong>
                </div>

                <div className="summary-row">
                  <span>Transactions</span>

                  <strong>
                    {backup.data.transactions.length}
                  </strong>
                </div>

                <div className="summary-row">
                  <span>Daily check-ins</span>

                  <strong>
                    {backup.data.dailyCheckIns.length}
                  </strong>
                </div>
              </div>
            )}

            <p className="settings-description">
              Export your current data first if you
              might need it later.
            </p>

            <div className="form-group">
              <label
                className="form-label"
                htmlFor="dataConfirmation"
              >
                Type{" "}
                <strong>
                  {modal === "reset"
                    ? "RESET"
                    : "RESTORE"}
                </strong>
                {" "}to confirm
              </label>

              <input
                id="dataConfirmation"
                className="form-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder={
                  modal === "reset"
                    ? "RESET"
                    : "RESTORE"
                }
                value={confirmation}
                onChange={(event) =>
                  setConfirmation(event.target.value)
                }
                disabled={busy}
              />
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="delete-dialog-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={closeModal}
                disabled={busy}
              >
                Cancel
              </button>

              <button
                type="button"
                className="btn btn-danger"
                onClick={
                  modal === "reset"
                    ? handleReset
                    : handleRestore
                }
                disabled={
                  busy ||
                  confirmation !==
                    (modal === "reset"
                      ? "RESET"
                      : "RESTORE")
                }
              >
                {busy
                  ? "Processing..."
                  : modal === "reset"
                  ? "Reset data"
                  : "Restore data"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default Settings;