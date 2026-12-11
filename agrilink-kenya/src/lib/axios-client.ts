import axios, { type AxiosInstance, type AxiosError } from "axios";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function createAxiosClient(): AxiosInstance {
  const baseURL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const client = axios.create({
    baseURL: `${baseURL}/api`,
    timeout: 15_000,
    headers: { "Content-Type": "application/json" },
  });

  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError<{ code?: string; message?: string; details?: unknown }>) => {
      const status = error.response?.status ?? 0;
      const payload = error.response?.data;
      const code = payload?.code ?? error.code ?? "unknown_error";
      const message = payload?.message ?? error.message ?? "Request failed";
      return Promise.reject(new ApiError(status, code, message, payload?.details));
    },
  );

  return client;
}

export const apiClient: AxiosInstance = createAxiosClient();