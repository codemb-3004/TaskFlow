// Horizontal bars: one green, darker as priority rises.
const ROWS = [
  { key: 'High', color: '#14532d' },
  { key: 'Medium', color: '#2b8a57' },
  { key: 'Low', color: '#4ea874' },
];

export default function PriorityChart({ byPriority }) {
  const largest = Math.max(1, ...Object.values(byPriority));

  return (
    <section className="card">
      <h2>Tasks by priority</h2>
      <ul className="bars">
        {ROWS.map((row) => (
          <li key={row.key} title={`${row.key}: ${byPriority[row.key]} task(s)`}>
            <span>{row.key}</span>
            <div className="bar-track">
              <div className="bar" style={{ width: `${(byPriority[row.key] / largest) * 100}%`, background: row.color }} />
            </div>
            <strong>{byPriority[row.key]}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
