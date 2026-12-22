// A small custom hook for "load data, show loading, show error, reload".
import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client.js';

// loadFunction must be stable (wrap it in useCallback), or this would loop.
export function useApi(loadFunction) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    loadFunction(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    // If the filters change before the reply arrives, cancel the old request.
    return () => controller.abort();
  }, [loadFunction, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, loading, reload };
}
