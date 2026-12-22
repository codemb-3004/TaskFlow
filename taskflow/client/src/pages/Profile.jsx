import { useCallback } from 'react';
import { fetchStats } from '../api/tasks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../utils/useApi.js';
import { formatDate } from '../utils/date.js';
import Alert from '../components/Alert.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const { data: stats, error, reload } = useApi(useCallback((signal) => fetchStats(signal), []));

  return (
    <>
      <header className="page-header">
        <h1>Your account</h1>
      </header>
      <Alert message={error} onRetry={reload} />
      <section className="card profile">
        <div className="avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</div>
        <dl className="details-list">
          <dt>Name</dt>
          <dd>{user.name}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Member since</dt>
          <dd>{formatDate(user.createdAt)}</dd>
          <dt>Tasks completed</dt>
          <dd>{stats ? `${stats.completed} of ${stats.total}` : '…'}</dd>
        </dl>
        <button type="button" className="btn btn-danger-outline" onClick={logout}>Log out</button>
      </section>
    </>
  );
}
