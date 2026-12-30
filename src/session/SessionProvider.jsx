import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import { SessionContext } from "./context";

const authPath = "/api/v1/auth";

async function readStaff(signal) {
  const { data } = await api.get(authPath + "/me", { signal });
  if (!Number.isSafeInteger(data?.id) || data.id <= 0 || !["ADMIN", "CASHIER"].includes(data.role)) {
    throw new Error("Unexpected staff session response");
  }
  return data;
}

export default function SessionProvider({ children }) {
  const [session, setSession] = useState({ status: "loading" });
  const acceptedStaff = useRef(null);
  const activeCheck = useRef(null);
  const channel = useRef(null);

  const acceptStaff = useCallback((staff) => {
    acceptedStaff.current = staff;
    setSession({ status: "ready", staff });
  }, []);

  const recheckSession = useCallback(async (acceptedId) => {
    activeCheck.current?.abort();
    const controller = new AbortController();
    activeCheck.current = controller;
    setSession({ status: "loading" });
    try {
      const staff = await readStaff(controller.signal);
      if (controller.signal.aborted) return;

      const previousStaff = acceptedStaff.current;
      if (previousStaff && previousStaff.id !== staff.id && staff.id !== acceptedId) {
        setSession({ status: "changed", previousStaff, staff });
      } else {
        acceptStaff(staff);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      setSession({ status: error.response?.status === 401 ? "signed-out" : "unavailable" });
    }
  }, [acceptStaff]);

  useEffect(() => {
    // A notification contains no identity. Only the server can tell us who owns the cookie.
    const broadcast = typeof BroadcastChannel === "function" ? new BroadcastChannel("pos:staff-session") : null;
    channel.current = broadcast;
    if (broadcast) {
      broadcast.onmessage = ({ data }) => {
        if (data === "session-changed") void recheckSession();
      };
    }
    void recheckSession();
    return () => {
      activeCheck.current?.abort();
      broadcast?.close();
      channel.current = null;
    };
  }, [recheckSession]);

  const expireSession = useCallback(() => {
    activeCheck.current?.abort();
    setSession({ status: "signed-out" });
  }, []);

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
    channel.current?.postMessage("session-changed");
    activeCheck.current?.abort();
    const staff = await readStaff();
    activeCheck.current?.abort();
    acceptStaff(staff);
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
    channel.current?.postMessage("session-changed");
  }

  return (
    <SessionContext.Provider value={{ ...session, recheckSession, signIn, signOut, expireSession }}>
      {children}
    </SessionContext.Provider>
  );
}
