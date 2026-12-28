import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

/** Página aberta pelo link do email: o link já deixa a pessoa com sessão iniciada. */
const ResetPassword = () => {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error(t("auth.shortPassword"));
    if (password !== repeat) return toast.error(t("reset.mismatch"));
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) return toast.error(error.message);
    setDone(true);
  };

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-5 pt-[calc(4rem+var(--safe-top))] pb-24">
      <div className="absolute right-4 top-[calc(1rem+var(--safe-top))]">
        <LanguageSwitcher />
      </div>
      <Card className="w-full gradient-card border-border/60 shadow-card">
        <CardContent className="space-y-4 p-6">
          {loading ? (
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
          ) : done ? (
            <>
              <h1 className="font-display text-2xl">{t("reset.done")}</h1>
              <p className="text-sm text-muted-foreground">{t("reset.doneDesc")}</p>
              <Button size="lg" className="w-full" onClick={() => navigate("/", { replace: true })}>
                {t("reset.enter")}
              </Button>
            </>
          ) : !user ? (
            <>
              <h1 className="font-display text-2xl">{t("reset.invalid")}</h1>
              <p className="text-sm text-muted-foreground">{t("reset.invalidDesc")}</p>
              <Link to="/auth?mode=forgot" className="block">
                <Button size="lg" className="w-full">
                  {t("reset.askNew")}
                </Button>
              </Link>
            </>
          ) : (
            <form onSubmit={save} className="space-y-4">
              <div>
                <h1 className="font-display text-2xl">{t("reset.title")}</h1>
                <p className="break-all text-sm text-muted-foreground">{user.email}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-password">{t("reset.new")}</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="repeat-password">{t("reset.repeat")}</Label>
                <Input
                  id="repeat-password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value)}
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("reset.save")}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
};

export default ResetPassword;
