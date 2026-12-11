import { z } from "zod";
import type { ParsedDarajaCallback } from "@/types/daraja.types";

export const darajaCallbackSchema = z.object({
  stkCallback: z.object({
    MerchantRequestID: z.string(),
    CheckoutRequestID: z.string(),
    ResultCode: z.number(),
    ResultDesc: z.string(),
    CallbackMetadata: z
      .object({
        Item: z.array(
          z.object({
            Name: z.string(),
            Value: z.union([z.string(), z.number()]),
          }),
        ),
      })
      .optional(),
  }),
});

export type DarajaCallbackInput = z.infer<typeof darajaCallbackSchema>;

export function parseDarajaCallback(raw: unknown): ParsedDarajaCallback {
  const parsed = darajaCallbackSchema.parse(raw);
  const { stkCallback } = parsed;

  const metadata = new Map<string, string | number>();
  if (stkCallback.CallbackMetadata) {
    for (const item of stkCallback.CallbackMetadata.Item) {
      metadata.set(item.Name, item.Value);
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