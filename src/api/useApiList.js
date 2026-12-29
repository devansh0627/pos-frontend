import { useEffect, useState } from "react";
import { api } from "./client";
import { useSession } from "../session/context";

export function useApiList(path) {
  const { expireSession } = useSession();
  const [result, setResult] = useState({ status: "loading", items: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data)) throw new Error("Unexpected list response");
        setResult({ status: "ready", items: data });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          expireSession();
          return;
        }
        setResult({ status: error.response?.status === 403 ? "forbidden" : "unavailable", items: [] });
      });
    return () => controller.abort();
  }, [path, attempt, expireSession]);

  function retry() {
    setResult({ status: "loading", items: [] });
    setAttempt((previous) => previous + 1);
  }

  return { ...result, retry };
}
