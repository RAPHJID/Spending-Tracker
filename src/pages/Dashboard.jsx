import { Link } from "react-router-dom";
import { Wallet, ArrowRight } from "lucide-react";

function Dashboard() {
  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">
          Your financial workspace
        </p>

        <h1 className="page-title">
          Overview
        </h1>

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
          your salary and allocating money to your
          spending envelopes.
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

export default Dashboard;