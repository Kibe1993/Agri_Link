import * as Linking from "expo-linking";

export async function openDialer(phoneNumber: string): Promise<boolean> {
  const cleaned = phoneNumber.replace(/[^\d+]/g, "");
  if (!cleaned) return false;
  try {
    const url = `tel:${cleaned}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openWhatsApp(phoneNumber: string): Promise<boolean> {
  const cleaned = phoneNumber.replace(/[^\d]/g, "");
  if (!cleaned) return false;
  try {
    const url = `https://wa.me/${cleaned}`;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openExternalUrl(url: string): Promise<boolean> {
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}