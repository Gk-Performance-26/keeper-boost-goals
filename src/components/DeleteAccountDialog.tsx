import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSubscription } from "@/hooks/useSubscription";
import { isTestMode } from "@/lib/paddle";
import { openStoreSubscriptions } from "@/lib/storeSubscription";
import { Checkbox } from "@/components/ui/checkbox";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";

const SUPPORT_EMAIL = "gkperformancehub.pt@gmail.com";

export function DeleteAccountDialog() {
  const { signOut } = useAuth();
  const { t } = useLanguage();
  const { subscription, hasPaidSub } = useSubscription();
  const [storeAcknowledged, setStoreAcknowledged] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const REQUIRED = t("delete.word");
  // Só a pessoa pode cancelar uma subscrição da App Store ou do Google Play.
  const hasStoreSubscription =
    hasPaidSub && subscription?.provider === "revenuecat" && !subscription.cancel_at_period_end;
  const canDelete = confirmText.trim().toUpperCase() === REQUIRED && (!hasStoreSubscription || storeAcknowledged);

  const handleDelete = async () => {
    if (!canDelete) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account", {
        body: { environment: isTestMode() ? "sandbox" : "live" },
      });
      if (error) throw error;
      toast.success(t("delete.success"));
      setOpen(false);
      // Sign out — local session is now invalid anyway
      await signOut();
    } catch (e: any) {
      const reason = e instanceof FunctionsHttpError ? await e.context.json().catch(() => null) : null;
      toast.error(
        reason?.error === "SUBSCRIPTION_CANCEL_FAILED"
          ? t("delete.cancelFailed", { email: SUPPORT_EMAIL })
          : t("delete.error") + (e.message ?? ""),
        { duration: 10000 },
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive">
          <Trash2 className="h-4 w-4" /> {t("delete.button")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <span className="block">{t("delete.description")}</span>
            <span className="block font-medium text-destructive">{t("delete.warning")}</span>
            {!hasStoreSubscription && <span className="block">{t("delete.storeNote")}</span>}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {hasStoreSubscription && (
          <div className="space-y-3 rounded-xl border border-destructive/50 bg-destructive/10 p-4">
            <p className="text-sm font-semibold">{t("delete.storeActive")}</p>
            <Button variant="outline" className="w-full" onClick={() => openStoreSubscriptions(subscription?.store)}>
              {t("delete.storeOpen")}
            </Button>
            <div className="flex items-start gap-2">
              <Checkbox
                id="store-acknowledged"
                checked={storeAcknowledged}
                onCheckedChange={(v) => setStoreAcknowledged(v === true)}
                className="mt-0.5"
              />
              <Label htmlFor="store-acknowledged" className="text-xs font-normal leading-snug">
                {t("delete.storeConfirm")}
              </Label>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="confirm-delete" className="text-xs">
            {t("delete.typePrompt")} <span className="font-mono font-bold">{REQUIRED}</span>
          </Label>
          <Input
            id="confirm-delete"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={REQUIRED}
            autoComplete="off"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              void handleDelete();
            }}
            disabled={submitting || !canDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {t("delete.deleting")}
              </>
            ) : (
              t("delete.confirm")
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
