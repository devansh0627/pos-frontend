import { api } from "./client";

export async function csrfHeaders(signal) {
  const { data } = await api.get("/api/v1/auth/csrf", { signal });
  if (!data?.headerName || !data?.token) {
    throw new Error("Missing security token");
  }
  return { [data.headerName]: data.token };
}
