import { z } from "zod";
import type { ParsedDarajaCallback } from "@/types/daraja.types";

const stkCallbackSchema = z.object({
  MerchantRequestID: z.string(),
  CheckoutRequestID: z.string(),
  ResultCode: z.number(),
  ResultDesc: z.string(),
  CallbackMetadata: z
    .object({
        Item: z.array(
          z.object({
            Name: z.string(),
            Value: z.union([z.string(), z.number()]).optional(),
          }),
        ),
    })
    .optional(),
});

export const darajaCallbackSchema = z.preprocess((raw) => {
  if (typeof raw === "object" && raw !== null) {
    if ("Body" in raw) {
      const body = (raw as { Body: unknown }).Body;
      if (typeof body === "object" && body !== null && "stkCallback" in body) {
        return (body as { stkCallback: unknown }).stkCallback;
      }
    }
    if ("stkCallback" in raw) {
      return (raw as { stkCallback: unknown }).stkCallback;
    }
  }
  return raw;
}, stkCallbackSchema);

export type DarajaCallbackInput = z.infer<typeof stkCallbackSchema>;

export function parseDarajaCallback(raw: unknown): ParsedDarajaCallback {
  const parsed = darajaCallbackSchema.parse(raw);
  const stkCallback = parsed;

  const metadata = new Map<string, string | number>();
  if (stkCallback.CallbackMetadata) {
    for (const item of stkCallback.CallbackMetadata.Item) {
      if (item.Value !== undefined) {
        metadata.set(item.Name, item.Value);
      }
    }
  }

  return {
    checkoutRequestId: stkCallback.CheckoutRequestID,
    merchantRequestId: stkCallback.MerchantRequestID,
    resultCode: stkCallback.ResultCode,
    resultDesc: stkCallback.ResultDesc,
    amount: metadata.has("Amount") ? Number(metadata.get("Amount")) : null,
    mpesaReceiptNumber: metadata.has("MpesaReceiptNumber")
      ? String(metadata.get("MpesaReceiptNumber"))
      : null,
    transactionDate: metadata.has("TransactionDate")
      ? String(metadata.get("TransactionDate"))
      : null,
    phoneNumber: metadata.has("PhoneNumber")
      ? String(metadata.get("PhoneNumber"))
      : null,
    isSuccess: stkCallback.ResultCode === 0,
  };
}