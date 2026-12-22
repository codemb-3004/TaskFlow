import { PRIORITIES, STATUSES } from '../utils/constants.js';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'dueDate:asc', label: 'Due date: soonest' },
  { value: 'dueDate:desc', label: 'Due date: latest' },
];

export default function TaskFilters({ search, onSearchChange, filters, onFilterChange, onClear }) {
  const hasFilters = search || filters.status || filters.priority || filters.overdue;

  return (
    <div className="filters card">
      <input
        type="search"
        className="filter-search"
        placeholder="Search by title…"
        aria-label="Search tasks by title"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        maxLength={100}
      />
      <select aria-label="Filter by status" value={filters.status} onChange={(e) => onFilterChange({ status: e.target.value })}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select aria-label="Filter by priority" value={filters.priority} onChange={(e) => onFilterChange({ priority: e.target.value })}>
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
      </select>
      <select aria-label="Sort tasks" value={filters.sort} onChange={(e) => onFilterChange({ sort: e.target.value })}>
        {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <label className="filter-check">
        <input type="checkbox" checked={filters.overdue} onChange={(e) => onFilterChange({ overdue: e.target.checked ? 'true' : '' })} />
        Overdue only
      </label>
      {hasFilters && (
        <button type="button" className="btn btn-small" onClick={onClear}>Clear</button>
      )}
    </div>
  );
}
