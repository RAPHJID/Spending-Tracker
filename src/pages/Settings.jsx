import { Link } from "react-router-dom";

import {
  Banknote,
  Database,
  Smartphone,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";

function Settings() {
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

      <section className="card">
        <h2 className="section-title">
          Budget
        </h2>

        <Link
          to="/payday"
          className="settings-row"
        >
          <Banknote size={21} />

          <div className="settings-row-content">
            <strong>Payday ritual</strong>
            <p>Manage your budget cycle</p>
          </div>

          <ChevronRight size={18} />
        </Link>

        <div className="settings-row">
          <ShieldCheck size={21} />

          <div className="settings-row-content">
            <strong>Currency</strong>
            <p>Qatari Riyal (QAR)</p>
          </div>
        </div>
      </section>

      <section
        className="card"
        style={{ marginTop: "16px" }}
      >
        <h2 className="section-title">
          Application
        </h2>

        <div className="settings-row">
          <Database size={21} />

          <div className="settings-row-content">
            <strong>Local storage</strong>
            <p>Financial data stored on this device</p>
          </div>
        </div>

        <div className="settings-row">
          <Smartphone size={21} />

          <div className="settings-row-content">
            <strong>Application version</strong>
            <p>Margin MVP 0.1.0</p>
          </div>
        </div>
      </section>
    </>
  );
}

export default Settings;