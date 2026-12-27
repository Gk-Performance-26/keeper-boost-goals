import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

/** Lembrete diário, marcado no próprio telemóvel (não passa pelo servidor). */
const NOTIFICATION_ID = 1001;
const STORAGE_KEY = "gk-reminder-time";

export const remindersSupported = () =>
  Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("LocalNotifications");

export function savedReminderTime(): string | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value && /^\d{2}:\d{2}$/.test(value) ? value : null;
  } catch {
    return null;
  }
}

export async function setReminder(time: string, text: { title: string; body: string }): Promise<"ok" | "denied"> {
  const permission = await LocalNotifications.requestPermissions();
  if (permission.display !== "granted") return "denied";
  const [hour, minute] = time.split(":").map(Number);
  await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] });
  await LocalNotifications.schedule({
    notifications: [{ id: NOTIFICATION_ID, ...text, schedule: { on: { hour, minute }, allowWhileIdle: true } }],
  });
  localStorage.setItem(STORAGE_KEY, time);
  return "ok";
}

export async function clearReminder() {
  await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] });
  localStorage.removeItem(STORAGE_KEY);
}
