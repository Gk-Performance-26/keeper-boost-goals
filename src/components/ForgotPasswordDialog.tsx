import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { isNativePlatform } from "@/lib/nativeAuth";

/** O link do email abre sempre no site, mesmo quando é pedido na app do telemóvel. */
const resetUrl = () =>
  `${isNativePlatform() ? "https://gkperformancehub.com" : window.location.origin}/reset-password`;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEmail: string;
}

export function ForgotPasswordDialog({ open, onOpenChange, initialEmail }: Props) {
  const { t } = useLanguage();
  const [email, setEmail] = useState(initialEmail);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEmail(initialEmail);
    setSent(false);
  }, [open, initialEmail]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().trim().email().safeParse(email);
    if (!parsed.success) return toast.error(t("auth.invalidEmail"));
    setSending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: resetUrl() });
    setSending(false);
    if (error) return toast.error(t("auth.somethingWrong"));
    setSent(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("auth.forgotTitle")}</DialogTitle>
          <DialogDescription>{sent ? t("auth.forgotSent") : t("auth.forgotDesc")}</DialogDescription>
        </DialogHeader>
        {sent ? (
          <Button onClick={() => onOpenChange(false)}>{t("auth.backToLogin")}</Button>
        ) : (
          <form onSubmit={send} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">{t("auth.email")}</Label>
              <Input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                maxLength={255}
              />
            </div>
            <Button type="submit" className="w-full" disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.forgotSend")}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
