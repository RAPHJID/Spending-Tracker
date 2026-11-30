import { CalendarDays } from "lucide-react";

function Calendar() {
  return (
    <>
      <header className="page-header">
        <p className="page-eyebrow">
          Your financial diary
        </p>

        <h1 className="page-title">
          Spending calendar
        </h1>

        <p className="page-description">
          Small decisions add up.
          See where your money goes every day.
        </p>
      </header>

      <section className="card empty-state">
        <div className="empty-state-icon">
          <CalendarDays size={32} />
        </div>

        <h2>Every day tells a story.</h2>

        <p>
          Your daily spending, no-spend days
          and financial check-ins will appear here.
        </p>
      </section>
    </>
  );
}

export default Calendar;