import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";

const SUPPORT_EMAIL = "gkperformancehub.pt@gmail.com";
const LINK = "font-medium text-primary underline-offset-4 hover:underline";

/** Página pública que o Google Play pede: como apagar a conta, o que se apaga e o que fica. */
const DeleteAccount = () => {
  const { t } = useLanguage();
  const { user } = useAuth();

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl space-y-6 px-5 pt-[calc(1.5rem+var(--safe-top))] pb-16 text-sm leading-relaxed text-muted-foreground">
        <div className="flex items-center justify-between">
          <Link to={user ? "/profile" : "/"}>
            <Button variant="ghost" size="sm" className="-ml-2">
              <ArrowLeft className="h-4 w-4" /> {t("common.back")}
            </Button>
          </Link>
          <LanguageSwitcher />
        </div>

        <h1 className="font-display text-2xl text-foreground">{t("deletePage.title")}</h1>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">{t("deletePage.stepsTitle")}</h2>
          <ol className="list-decimal space-y-1 pl-5">
            <li>{t("deletePage.step1")}</li>
            <li>{t("deletePage.step2")}</li>
            <li>{t("deletePage.step3")}</li>
          </ol>
          <p>{t("deletePage.stepsNote")}</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">{t("deletePage.mailTitle")}</h2>
          <p>{t("deletePage.mail")}</p>
          <p>
            <a className={LINK} href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t("deletePage.mailSubject"))}`}>
              {SUPPORT_EMAIL}
            </a>
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">{t("deletePage.goneTitle")}</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t("deletePage.gone1")}</li>
            <li>{t("deletePage.gone2")}</li>
            <li>{t("deletePage.gone3")}</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">{t("deletePage.keptTitle")}</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t("deletePage.kept1")}</li>
            <li>{t("deletePage.kept2")}</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">{t("deletePage.subTitle")}</h2>
          <p>{t("deletePage.sub")}</p>
        </section>

        <Link to="/privacy" className={`block w-fit ${LINK}`}>{t("deletePage.privacy")}</Link>
      </div>
    </main>
  );
};

export default DeleteAccount;
