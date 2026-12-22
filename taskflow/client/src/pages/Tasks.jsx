import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchTasks } from '../api/tasks.js';
import { useDebounce } from '../utils/useDebounce.js';
import { useApi } from '../utils/useApi.js';
import { useTaskActions } from '../utils/useTaskActions.js';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import TaskDialogs from '../components/TaskDialogs.jsx';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskList from '../components/TaskList.jsx';

export default function Tasks() {
  // Filters live in the URL, so they survive a refresh and can be linked to.
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const priority = params.get('priority') || '';
  const overdue = params.get('overdue') === 'true';
  const sort = params.get('sort') || 'createdAt:desc';
  const search = params.get('search') || '';

  const updateParams = useCallback(
    (changes) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  // Debounce: the input updates instantly, the server is asked after typing pauses.
  const debouncedSearch = useDebounce(search, 350);

  const load = useCallback(
    (signal) => {
      const [sortBy, order] = sort.split(':');
      return fetchTasks(
        {
          search: debouncedSearch || undefined,
          status: status || undefined,
          priority: priority || undefined,
          overdue: overdue || undefined,
          sortBy,
          order,
        },
        signal
      );
    },
    [debouncedSearch, status, priority, overdue, sort]
  );

  const { data: tasks, error, loading, reload } = useApi(load);
  const { dialog, setDialog, openDialog, changeStatus, actionError } = useTaskActions(reload);
  const isFiltered = Boolean(search || status || priority || overdue);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Tasks</h1>
          <p className="muted">
            {loading || !tasks ? 'Loading…' : `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}${isFiltered ? ' found' : ''}`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openDialog('create')}>+ New task</button>
      </header>

      <TaskFilters
        search={search}
        onSearchChange={(value) => updateParams({ search: value })}
        filters={{ status, priority, overdue, sort }}
        onFilterChange={updateParams}
        onClear={() => setParams({}, { replace: true })}
      />

      <Alert message={error} onRetry={reload} />
      <Alert message={actionError} />
      {loading && !tasks && <Spinner />}

      {tasks && !error && (
        <TaskList
          tasks={tasks}
          emptyMessage={isFiltered ? 'No tasks match these filters.' : 'No tasks yet. Create your first task.'}
          onOpen={openDialog}
          onStatusChange={changeStatus}
        />
      )}

      <TaskDialogs dialog={dialog} setDialog={setDialog} onChanged={reload} />
    </>
  );
}
