import { Wallet } from "lucide-react";
import { Link } from "react-router-dom";

function Envelopes() {
  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">
          Budget management
        </p>

        <h1 className="page-title">
          Envelopes
        </h1>

        <p className="page-description">
          Separate your money by purpose.
        </p>
      </header>

      <section className="card empty-state">
        <div className="empty-state-icon">
          <Wallet size={32} />
        </div>

        <h2>Your money needs a home.</h2>

        <p>
          Create spending envelopes for food,
          savings, emergencies and other expenses.
        </p>

        <Link
          to="/payday"
          className="btn btn-primary"
        >
          Go to payday
        </Link>
      </section>
    </>
  );
}

export default Envelopes;