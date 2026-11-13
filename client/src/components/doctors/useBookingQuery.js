import { useCallback, useEffect, useState } from "react";
import api from "../../lib/api.js";

export default function useBookingQuery(path, { keepPrevious = false, refreshKey } = {}) {
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState({});
  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!path) return;
    const request = new AbortController();
    api.get(path, { signal: request.signal })
      .then(({ data }) => {
        if (!request.signal.aborted) setResponse({ path, revision, refreshKey, data });
      })
      .catch((error) => {
        if (!request.signal.aborted) setResponse({ path, revision, refreshKey, error });
      });
    return () => request.abort();
  }, [path, revision, refreshKey]);

  if (!path) return { reload, loading: false };
  if (response.path !== path || response.revision !== revision || response.refreshKey !== refreshKey) {
    return { reload, loading: true, data: keepPrevious ? response.data : undefined };
  }
  return { reload, loading: false, data: response.data, error: response.error };
}
