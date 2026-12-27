import { useState } from "react";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/contexts/LanguageContext";
import { clearReminder, remindersSupported, savedReminderTime, setReminder } from "@/lib/reminders";

const DEFAULT_TIME = "18:00";

/** Lembrete diário para treinar. Só existe na app do telemóvel. */
export function ReminderSettings() {
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState(() => savedReminderTime() !== null);
  const [time, setTime] = useState(() => savedReminderTime() ?? DEFAULT_TIME);

  if (!remindersSupported()) return null;

  const schedule = async (value: string) => {
    try {
      const result = await setReminder(value, { title: t("reminder.notifTitle"), body: t("reminder.notifBody") });
      if (result === "denied") {
        setEnabled(false);
        toast.error(t("reminder.denied"), { duration: 8000 });
        return;
      }
      setEnabled(true);
      toast.success(t("reminder.saved", { time: value }));
    } catch (e) {
      console.error(e);
      setEnabled(false);
      toast.error(t("reminder.error"));
    }
  };

  const toggle = async (on: boolean) => {
    if (on) return schedule(time);
    setEnabled(false);
    await clearReminder().catch(console.error);
    toast.success(t("reminder.off"));
  };

  return (
    <Card className="gradient-card border-border/60">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <BellRing className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold">{t("reminder.title")}</p>
              <p className="text-xs text-muted-foreground">{t("reminder.desc")}</p>
            </div>
          </div>
          <Switch checked={enabled} onCheckedChange={toggle} aria-label={t("reminder.title")} />
        </div>
        {enabled && (
          <Input
            type="time"
            value={time}
            aria-label={t("reminder.time")}
            onChange={(e) => setTime(e.target.value)}
            onBlur={() => time && time !== savedReminderTime() && schedule(time)}
            className="w-32"
          />
        )}
      </CardContent>
    </Card>
  );
}
