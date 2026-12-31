import { useCallback, useEffect, useState } from "react";
import { api } from "./client";
import { useSession } from "../session/context";

export function useApiResource(path) {
  const { expireSession } = useSession();
  const [result, setResult] = useState({ status: "loading" });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ status: "ready", data });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      const status = error.response?.status;
      if (status === 401) expireSession();
      else setResult({ status: status === 403 || status === 404 ? "denied" : "failed" });
    });
    return () => controller.abort();
  }, [path, revision, expireSession]);

  const reload = useCallback(() => {
    setResult({ status: "loading" });
    setRevision((previous) => previous + 1);
  }, []);

  return { ...result, reload };
}
