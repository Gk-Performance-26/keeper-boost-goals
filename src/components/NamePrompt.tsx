import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useInvalidateProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { cleanName, isValidName, NAME_MAX_LENGTH } from "@/lib/profileName";

/** Aparece no Início a quem ainda não tem nome (o ranking mostra "Guarda-redes"). */
export function NamePrompt() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const invalidateProfile = useInvalidateProfile();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidName(name)) return toast.error(t("profile.nameInvalid"));
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ display_name: cleanName(name) }).eq("user_id", user!.id);
    setSaving(false);
    if (error) return toast.error(t("onb.couldNotSave"));
    toast.success(t("profile.saved"));
    invalidateProfile();
  };

  return (
    <Card className="border-primary/40 bg-primary/5">
      <CardContent className="space-y-3 p-4">
        <div>
          <p className="font-display text-base font-bold">{t("home.nameTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("home.nameDesc")}</p>
        </div>
        <form onSubmit={save} className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX_LENGTH}
            aria-label={t("profile.name")}
          />
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.save")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
