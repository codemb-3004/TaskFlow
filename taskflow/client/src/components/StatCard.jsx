import { Link } from 'react-router-dom';

export default function StatCard({ label, value, tone, to }) {
  return (
    <Link to={to} className={`card stat stat-${tone}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </Link>
  );
}
