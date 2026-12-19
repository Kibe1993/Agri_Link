import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig } from "axios";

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

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 500;

type RetryConfig = {
  retryCount?: number;
};

function isRetryableError(error: AxiosError): boolean {
  const status = error.response?.status ?? 0;
  if (status >= 500) return true;
  const code = error.code;
  if (code === "ECONNABORTED" || code === "ETIMEDOUT" || code === "ERR_NETWORK") return true;
  return false;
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
    async (error: AxiosError<{ code?: string; message?: string; details?: unknown }> & RetryConfig) => {
      const config = error.config as InternalAxiosRequestConfig & RetryConfig;
      const retryCount = config?.retryCount ?? 0;

      if (isRetryableError(error) && retryCount < MAX_RETRIES) {
        const delay = RETRY_BASE_DELAY_MS * Math.pow(2, retryCount);
        await new Promise((resolve) => setTimeout(resolve, delay));
        if (config) {
          config.retryCount = retryCount + 1;
        }
        return client.request(config);
      }

      const status = error.response?.status ?? 0;
      const payload = error.response?.data as Record<string, unknown> | undefined;
      const nestedError = typeof payload?.error === "object" && payload?.error !== null
        ? (payload.error as Record<string, unknown>)
        : undefined;
      const errorString = typeof payload?.error === "string" ? payload.error : undefined;
      const code = (nestedError?.code as string) ?? (payload?.code as string) ?? error.code ?? "unknown_error";
      const message = (nestedError?.message as string) ?? errorString ?? (payload?.message as string) ?? error.message ?? "Request failed";
      const details = nestedError?.details ?? payload?.details ?? payload?.reasons;
      return Promise.reject(new ApiError(status, code, message, details));
    },
  );

  return client;
}

export const apiClient: AxiosInstance = createAxiosClient();