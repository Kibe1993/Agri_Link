import type {
  DarajaEnvironment,
  DarajaTokenResponse,
  DarajaStkPushResponse,
  DarajaQueryResponse,
} from "@/types/daraja.types";
import { getEnv } from "@/lib/env";
import { logError, logInfo } from "@/lib/logger";

type CachedToken = {
  token: string;
  expiresAt: number;
};

let tokenCache: CachedToken | null = null;

const DARAJA_OAUTH_TIMEOUT_MS = 10_000;
const DARAJA_STK_PUSH_TIMEOUT_MS = 30_000;
const DARAJA_STK_QUERY_TIMEOUT_MS = 15_000;
const DARAJA_MAX_RETRIES = 3;
const DARAJA_RETRY_BASE_DELAY_MS = 500;

function getDarajaConfig() {
  const env = getEnv();
  return {
    environment: env.DARAJA_ENVIRONMENT,
    consumerKey: env.DARAJA_CONSUMER_KEY,
    consumerSecret: env.DARAJA_CONSUMER_SECRET,
    shortcode: env.DARAJA_SHORTCODE,
    passkey: env.DARAJA_PASSKEY,
    callbackUrl: env.DARAJA_CALLBACK_URL,
  };
}

function getBaseUrl(env: DarajaEnvironment): string {
  return env === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

function getOAuthUrl(env: DarajaEnvironment): string {
  const base = getBaseUrl(env);
  return env === "production"
    ? `${base}/oauth/v1/generate?grant_type=client_credentials`
    : `${base}/oauth/v1/generate?grant_type=client_credentials`;
}

function isRetryable(status: number): boolean {
  return status === 0 || status >= 500;
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  label: string,
): Promise<Response> {
  for (let attempt = 1; attempt <= DARAJA_MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!isRetryable(res.status)) {
        return res;
      }
      if (attempt < DARAJA_MAX_RETRIES) {
        const delay = DARAJA_RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1);
        logInfo("daraja.retry", { label, attempt, status: res.status, delay });
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      return res;
    } catch (error) {
      if (attempt < DARAJA_MAX_RETRIES) {
        const delay = DARAJA_RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1);
        logInfo("daraja.retry", { label, attempt, error: error instanceof Error ? error.message : "unknown", delay });
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw new Error(`Daraja ${label} failed after ${DARAJA_MAX_RETRIES} retries`);
}

async function getAccessToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) {
    return tokenCache.token;
  }

  const { environment, consumerKey, consumerSecret } = getDarajaConfig();
  logInfo("daraja.oauth.request", { environment, consumer_key_present: Boolean(consumerKey), consumer_secret_present: Boolean(consumerSecret) });
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

  const res = await fetchWithRetry(
    getOAuthUrl(environment),
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
    },
    DARAJA_OAUTH_TIMEOUT_MS,
    "oauth",
  );

  if (!res.ok) {
    logError("daraja.oauth.failed", { status: res.status, status_text: res.statusText });
    throw new Error(`Daraja OAuth failed: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as DarajaTokenResponse;
  const expiresIn = parseInt(data.expires_in, 10) || 3600;
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + expiresIn * 1000,
  };
  logInfo("daraja.oauth.success", { expires_in: expiresIn });
  return data.access_token;
}

function generatePassword(timestamp: string): string {
  const { shortcode, passkey } = getDarajaConfig();
  return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
}

function formatPhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) cleaned = `254${cleaned.slice(1)}`;
  if (cleaned.startsWith("254")) return cleaned;
  if (cleaned.length === 9) return `254${cleaned}`;
  return cleaned;
}

export async function stkPush(
  phone: string,
  amount: number,
  accountReference: string,
  transactionDesc: string,
): Promise<DarajaStkPushResponse> {
  const { environment, shortcode, callbackUrl } = getDarajaConfig();
  const token = await getAccessToken();
  const timestamp = new Date()
    .toISOString()
    .replace(/[-T:.Z]/g, "")
    .slice(0, 14);
  const password = generatePassword(timestamp);
  const formattedPhone = formatPhone(phone);

  const body = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline" as const,
    Amount: Math.round(amount),
    PartyA: formattedPhone,
    PartyB: shortcode,
    PhoneNumber: formattedPhone,
    CallBackURL: callbackUrl,
    AccountReference: accountReference,
    TransactionDesc: transactionDesc.slice(0, 13),
  };

  const url = `${getBaseUrl(environment)}/mpesa/stkpush/v1/processrequest`;
  const res = await fetchWithRetry(
    url,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    DARAJA_STK_PUSH_TIMEOUT_MS,
    "stkpush",
  );

  const data = await res.json();
  if (!res.ok) {
    logError("daraja.stkpush_failed", { status: res.status, data });
    throw new Error(`Daraja STK Push failed: ${JSON.stringify(data)}`);
  }
  return data as DarajaStkPushResponse;
}

export async function queryStkPush(checkoutRequestId: string): Promise<DarajaQueryResponse> {
  const { environment, shortcode } = getDarajaConfig();
  const token = await getAccessToken();
  const timestamp = new Date()
    .toISOString()
    .replace(/[-T:.Z]/g, "")
    .slice(0, 14);
  const password = generatePassword(timestamp);

  const body = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    CheckoutRequestID: checkoutRequestId,
  };

  const url = `${getBaseUrl(environment)}/mpesa/stkpushquery/v1/query`;
  const res = await fetchWithRetry(
    url,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    DARAJA_STK_QUERY_TIMEOUT_MS,
    "stkquery",
  );

  const data = await res.json();
  if (!res.ok) {
    logError("daraja.stkquery_failed", { status: res.status, data });
    throw new Error(`Daraja STK Query failed: ${JSON.stringify(data)}`);
  }
  return data as DarajaQueryResponse;
}
const DARAJA_REVERSAL_TIMEOUT_MS = 30_000;

export async function requestReversal(
  transactionId: string,
  amount: number,
  occasion: string,
  securityCredential: string,
  initiatorName: string,
): Promise<{ ResponseCode: string; ResponseDescription: string }> {
  const { environment, shortcode } = getDarajaConfig();
  const token = await getAccessToken();

  const body = {
    CommandID: "TransactionReversal" as const,
    ReceiverParty: shortcode,
    RecieverIdentifierType: "11" as const,
    TransactionID: transactionId,
    Amount: Math.round(amount),
    Occassion: occasion.slice(0, 100),
    SecurityCredential: securityCredential,
    Initiator: initiatorName,
    ThirdPartyType: "11" as const,
    OriginalRecieptIdentifier: transactionId,
  };

  const url = `${getBaseUrl(environment)}/mpesa/reversal/v1/request`;
  const res = await fetchWithRetry(
    url,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    DARAJA_REVERSAL_TIMEOUT_MS,
    "reversal",
  );

  const data = await res.json();
  if (!res.ok) {
    logError("daraja.reversal_failed", { status: res.status, data, transactionId });
    throw new Error(`Daraja Reversal failed: ${JSON.stringify(data)}`);
  }

  logInfo("daraja.reversal_success", { transactionId, amount });
  return data as { ResponseCode: string; ResponseDescription: string };
}