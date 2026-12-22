import type { AxiosError, InternalAxiosRequestConfig } from "axios";

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 500;

interface RetryConfig {
  retryCount?: number;
}

export function isRetryableError(error: AxiosError): boolean {
  const status = error.response?.status ?? 0;
  if (status >= 500) return true;
  const code = error.code;
  if (code === "ECONNABORTED" || code === "ETIMEDOUT" || code === "ERR_NETWORK") return true;
  return false;
}

export function getRetryDelay(retryCount: number): number {
  return RETRY_BASE_DELAY_MS * Math.pow(2, retryCount);
}

export function shouldRetry(error: AxiosError, retryCount: number): boolean {
  return isRetryableError(error) && retryCount < MAX_RETRIES;
}

export function attachRetryConfig(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig & RetryConfig {
  const retryConfig = config as InternalAxiosRequestConfig & RetryConfig;
  if (retryConfig.retryCount === undefined) {
    retryConfig.retryCount = 0;
  }
  return retryConfig;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export { MAX_RETRIES, RETRY_BASE_DELAY_MS };
export type { RetryConfig };