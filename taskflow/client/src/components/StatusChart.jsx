// A donut chart made with a CSS gradient, so no chart library is needed.
const SEGMENTS = [
  { key: 'completed', label: 'Completed', color: '#15803d' },
  { key: 'inProgress', label: 'In Progress', color: '#2563eb' },
  { key: 'pending', label: 'Pending', color: '#d97706' },
];

export default function StatusChart({ stats }) {
  const percent = (count) => (stats.total ? (count / stats.total) * 100 : 0);

  // Each segment starts where the previous one ended. A thin white gap separates them.
  let start = 0;
  const present = SEGMENTS.filter((s) => stats[s.key] > 0);
  const stops = present.map((segment) => {
    const end = start + percent(stats[segment.key]);
    const gap = present.length > 1 ? 0.6 : 0;
    const stop = `${segment.color} ${start}% ${end - gap}%, #fff ${end - gap}% ${end}%`;
    start = end;
    return stop;
  });

  return (
    <section className="card">
      <h2>Status breakdown</h2>
      <div className="donut-row">
        <div
          className="donut"
          style={{ background: stops.length ? `conic-gradient(${stops.join(', ')})` : '#e5e7eb' }}
          role="img"
          aria-label={`${Math.round(percent(stats.completed))}% of tasks completed`}
        >
          <div className="donut-hole">
            <strong>{Math.round(percent(stats.completed))}%</strong>
            <span>done</span>
          </div>
        </div>
        <ul className="legend">
          {SEGMENTS.map((s) => (
            <li key={s.key} title={`${Math.round(percent(stats[s.key]))}% of all tasks`}>
              <span className="dot" style={{ background: s.color }} />
              {s.label}
              <strong>{stats[s.key]}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
