import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchStats, fetchTasks } from '../api/tasks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../utils/useApi.js';
import { useTaskActions } from '../utils/useTaskActions.js';
import Alert from '../components/Alert.jsx';
import PriorityChart from '../components/PriorityChart.jsx';
import Spinner from '../components/Spinner.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusChart from '../components/StatusChart.jsx';
import TaskDialogs from '../components/TaskDialogs.jsx';
import TaskList from '../components/TaskList.jsx';

export default function Dashboard() {
  const { user } = useAuth();

  const load = useCallback(async (signal) => {
    const [stats, tasks] = await Promise.all([fetchStats(signal), fetchTasks({}, signal)]);
    return { stats, recent: tasks.slice(0, 5) };
  }, []);

  const { data, error, loading, reload } = useApi(load);
  const { dialog, setDialog, openDialog, changeStatus, actionError } = useTaskActions(reload);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Hello, {user.name.split(' ')[0]}</h1>
          <p className="muted">Here is where your work stands today.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openDialog('create')}>+ New task</button>
      </header>

      <Alert message={error} onRetry={reload} />
      <Alert message={actionError} />
      {loading && !data && <Spinner />}

      {data && (
        <>
          <div className="stats">
            <StatCard label="Total tasks" value={data.stats.total} tone="total" to="/tasks" />
            <StatCard label="Pending" value={data.stats.pending} tone="pending" to="/tasks?status=Pending" />
            <StatCard label="In progress" value={data.stats.inProgress} tone="progress" to="/tasks?status=In+Progress" />
            <StatCard label="Completed" value={data.stats.completed} tone="completed" to="/tasks?status=Completed" />
            <StatCard label="Overdue" value={data.stats.overdue} tone="overdue" to="/tasks?overdue=true" />
          </div>

          <div className="charts">
            <StatusChart stats={data.stats} />
            <PriorityChart byPriority={data.stats.byPriority} />
          </div>

          <section>
            <div className="section-header">
              <h2>Recent tasks</h2>
              <Link to="/tasks">View all</Link>
            </div>
            <TaskList
              tasks={data.recent}
              emptyMessage="No tasks yet. Create your first task to get started."
              onOpen={openDialog}
              onStatusChange={changeStatus}
            />
          </section>
        </>
      )}

      <TaskDialogs dialog={dialog} setDialog={setDialog} onChanged={reload} />
    </>
  );
}
