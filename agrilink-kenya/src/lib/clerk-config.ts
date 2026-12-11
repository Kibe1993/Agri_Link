const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

export const clerkPublishableKey = publishableKey;
export const hasValidClerkPublishableKey =
  /^pk_(?:test|live)_[A-Za-z0-9+/=_-]{8,}$/.test(publishableKey);
