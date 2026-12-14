import { headers } from "next/headers";

export async function getCorrelationId(): Promise<string | undefined> {
  const headerList = await headers();
  return headerList.get("x-correlation-id") ?? undefined;
}