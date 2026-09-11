const DAYS_IN_MOCK_MONTH = 30;

export default function CalendarWidget({ label, data }) {
  const eventByDate = new Map((data.days ?? []).map((d) => [d.date, d.label]));

  return (
    <div className="widget-calendar">
      <div className="label">{label}</div>
      <div className="calendar-grid">
        {Array.from({ length: DAYS_IN_MOCK_MONTH }, (_, i) => i + 1).map((date) => {
          const event = eventByDate.get(date);
          return (
            <div key={date} className={`calendar-cell${event ? " has-event" : ""}`} title={event}>
              <span className="calendar-date">{date}</span>
              {event ? <span className="calendar-dot" /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
