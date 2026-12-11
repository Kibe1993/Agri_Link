import type {
  DarajaEnvironment,
  DarajaTokenResponse,
  DarajaStkPushResponse,
  DarajaQueryResponse,
} from "@/types/daraja.types";

type CachedToken = {
  token: string;
  expiresAt: number;
};

let tokenCache: CachedToken | null = null;

function getEnv(): {
  environment: DarajaEnvironment;
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
} {
  const environment = (process.env.DARAJA_ENVIRONMENT ?? "sandbox") as DarajaEnvironment;
  const consumerKey = process.env.DARAJA_CONSUMER_KEY;
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const callbackUrl = process.env.DARAJA_CALLBACK_URL;

  if (!consumerKey || !consumerSecret || !shortcode || !passkey || !callbackUrl) {
    throw new Error("Missing Daraja configuration. Check DARAJA_* environment variables.");
  }

  return { environment, consumerKey, consumerSecret, shortcode, passkey, callbackUrl };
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

async function getAccessToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) {
    return tokenCache.token;
  }

  const { environment, consumerKey, consumerSecret } = getEnv();
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

  const res = await fetch(getOAuthUrl(environment), {
    method: "GET",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Daraja OAuth failed: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as DarajaTokenResponse;
  const expiresIn = parseInt(data.expires_in, 10) || 3600;
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + expiresIn * 1000,
  };
  return data.access_token;
}

function generatePassword(timestamp: string): string {
  const { shortcode, passkey } = getEnv();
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
  const { environment, shortcode, callbackUrl } = getEnv();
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
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Daraja STK Push failed: ${JSON.stringify(data)}`);
  }
  return data as DarajaStkPushResponse;
}

export async function queryStkPush(checkoutRequestId: string): Promise<DarajaQueryResponse> {
  const { environment, shortcode } = getEnv();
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
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Daraja STK Query failed: ${JSON.stringify(data)}`);
  }
  return data as DarajaQueryResponse;
}