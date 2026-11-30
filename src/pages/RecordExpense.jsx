import { Receipt } from "lucide-react";

function RecordExpense() {
  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">
          Stay accountable
        </p>

        <h1 className="page-title">
          Record expense
        </h1>

        <p className="page-description">
          No expense is too small to count.
        </p>
      </header>

      <section className="card empty-state">
        <div className="empty-state-icon">
          <Receipt size={32} />
        </div>

        <h2>Make every cent count.</h2>

        <p>
          Quick expense recording will be
          available after payday allocation
          is implemented.
        </p>
      </section>
    </>
  );
}

export default RecordExpense;