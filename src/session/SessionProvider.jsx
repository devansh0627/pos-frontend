import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import { SessionContext } from "./context";

const authPath = "/api/v1/auth";

async function readStaff(signal) {
  const { data } = await api.get(authPath + "/me", { signal });
  if (!["ADMIN", "CASHIER"].includes(data?.role)) {
    throw new Error("Unexpected staff session response");
  }
  return data;
}

async function csrfHeaders() {
  const { data } = await api.get(authPath + "/csrf");
  if (!data?.headerName || !data?.token) {
    throw new Error("Missing security token");
  }
  return { [data.headerName]: data.token };
}

export default function SessionProvider({ children }) {
  const [session, setSession] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    readStaff(controller.signal)
      .then((staff) => {
        if (!controller.signal.aborted) setSession({ status: "ready", staff });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setSession({ status: error.response?.status === 401 ? "signed-out" : "unavailable" });
      });
    return () => controller.abort();
  }, [attempt]);

  function retrySession() {
    setSession({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  async function signIn(username, password) {
    const headers = await csrfHeaders();
    try {
      await api.post(
        authPath + "/login",
        new URLSearchParams({ username, password }),
        { headers },
      );
    } catch (error) {
      if (error.response?.status === 401) return "invalid";
      if (error.response?.status === 403) return "csrf";
      throw error;
    }
    const staff = await readStaff();
    setSession({ status: "ready", staff });
    return "success";
  }

  async function signOut() {
    try {
      const headers = await csrfHeaders();
      await api.post(authPath + "/logout", null, { headers });
    } catch (error) {
      if (error.response?.status !== 401) throw error;
    }
    expireSession();
  }

  const expireSession = useCallback(() => {
    setSession({ status: "signed-out" });
  }, []);

  return (
    <SessionContext.Provider value={{ ...session, retrySession, signIn, signOut, expireSession }}>
      {children}
    </SessionContext.Provider>
  );
}
