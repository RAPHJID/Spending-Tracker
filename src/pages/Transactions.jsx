import { ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";

function Transactions() {
  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">
          Every cent accounted for
        </p>

        <h1 className="page-title">
          Transactions
        </h1>

        <p className="page-description">
          A complete history of your financial
          activity.
        </p>
      </header>

      <section className="card empty-state">
        <div className="empty-state-icon">
          <ReceiptText size={32} />
        </div>

        <h2>No transactions yet.</h2>

        <p>
          Your income, expenses and envelope
          transfers will appear here.
        </p>

        <Link
          to="/record"
          className="btn btn-primary"
        >
          Record expense
        </Link>
      </section>
    </>
  );
}

export default Transactions;