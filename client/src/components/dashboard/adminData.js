import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import api, { errorMessage } from "../../lib/api.js";
import { refreshUnread } from "../../store/notifications.js";

export function useAdminData(url) {
  const [result, setResult] = useState({ url, data: null, error: "" });
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    api.get(url, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ url, data, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ url, data: null, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [url, revision]);

  const update = (change) => setResult((current) => ({ ...current, data: change(current.data) }));
  const { data, error } = result.url === url ? result : { data: null, error: "" };
  return { data, error, reload, update };
}

export function useAdminActions(onChange) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  async function perform(action) {
    setBusy(true);
    try {
      const { data } = await action.request();
      action.update(data);
      setConfirmation(null);
      toast.success(typeof data.message === "string" ? data.message : action.success);
      onChange();
      dispatch(refreshUnread());
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function confirm(action) {
    setConfirmation(action);
  }

  function close() {
    if (!busy) setConfirmation(null);
  }

  return { busy, confirmation, perform, confirm, close };
}
