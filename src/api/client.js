import axios from "axios";

export const api = axios.create({
  baseURL: "/backend",
  timeout: 10000,
});
