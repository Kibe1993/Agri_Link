import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiResult, ApiError } from "./types";
import { getEnv } from "@/lib/env";
import { isRetryableError, getRetryDelay, generateIdempotencyKey } from "./retry";

let client: AxiosInstance | null = null;
let tokenGetter: (() => Promise<string | null>) | null = null;
let onUnauthorized: (() => void) | null = null;

const MAX_RETRIES = 3;

interface RetryConfig {
  retryCount?: number;
}

export function setTokenGetter(getter: () => Promise<string | null>): void {
  tokenGetter = getter;
}

export function setOnUnauthorized(handler: () => void): void {
  onUnauthorized = handler;
}

function createClient(): AxiosInstance {
  const env = getEnv();
  const instance = axios.create({
    baseURL: env.EXPO_PUBLIC_AGRILINK_API_URL,
    timeout: 30000,
    headers: { "Content-Type": "application/json" },
  });

  instance.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    if (tokenGetter) {
      const token = await tokenGetter();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    const retryConfig = config as InternalAxiosRequestConfig & RetryConfig;
    if (retryConfig.retryCount === undefined) {
      retryConfig.retryCount = 0;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError & RetryConfig) => {
      const config = error.config as InternalAxiosRequestConfig & RetryConfig | undefined;
      const retryCount = config?.retryCount ?? 0;

      if (config && isRetryableError(error) && retryCount < MAX_RETRIES) {
        const delay = getRetryDelay(retryCount);
        await new Promise((resolve) => setTimeout(resolve, delay));
        config.retryCount = retryCount + 1;
        return instance.request(config);
      }

      if (error.response?.status === 401 && onUnauthorized) {
        onUnauthorized();
      }
      return Promise.reject(error);
    },
  );

  return instance;
}

export function getIdempotencyKey(): string {
  return generateIdempotencyKey();
}

export function getApiClient(): AxiosInstance {
  if (!client) {
    client = createClient();
  }
  return client;
}

export function normaliseError(error: unknown): ApiError {
  if (typeof error === "object" && error !== null && "response" in error) {
    const axiosError = error as AxiosError<{ error?: string; code?: string; details?: unknown }>;
    const status = axiosError.response?.status ?? 500;
    const data = axiosError.response?.data as {
      error?: string | { code?: string; message?: string };
      code?: string;
      details?: unknown;
    };
    const apiError = data?.error;
    const message =
      typeof apiError === "string"
        ? apiError
        : typeof apiError === "object" && apiError !== null
          ? (apiError.message ?? apiError.code ?? axiosError.message ?? "An error occurred")
          : axiosError.message ?? "An error occurred";
    return {
      code: data?.code ?? `http.${status}`,
      message,
      details: data?.details,
      statusCode: status,
    };
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const err = error as { message: string };
    return {
      code: "network",
      message: err.message,
      statusCode: 0,
    };
  }
  return {
    code: "unknown_error",
    message: "An unexpected error occurred",
    statusCode: 0,
  };
}

export function ok<T>(data: T): ApiResult<T> {
  return { ok: true, data, error: null };
}

export function fail<T>(error: ApiError): ApiResult<T> {
  return { ok: false, data: null, error };
}

export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const response = await getApiClient().get<{ data?: T } | T>(url, { params });
    const data = (response.data as { data?: T })?.data ?? (response.data as T);
    return ok(data);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function apiPost<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await getApiClient().post<{ data?: T } | T>(url, body);
    const data = (response.data as { data?: T })?.data ?? (response.data as T);
    return ok(data);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await getApiClient().patch<{ data?: T } | T>(url, body);
    const data = (response.data as { data?: T })?.data ?? (response.data as T);
    return ok(data);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function apiPut<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await getApiClient().put<{ data?: T } | T>(url, body);
    const data = (response.data as { data?: T })?.data ?? (response.data as T);
    return ok(data);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function apiDelete<T>(url: string): Promise<ApiResult<T>> {
  try {
    const response = await getApiClient().delete<{ data?: T } | T>(url);
    const data = (response.data as { data?: T })?.data ?? (response.data as T);
    return ok(data);
  } catch (error) {
    return fail(normaliseError(error));
  }
}