import { Link } from "react-router-dom";
import { CalendarDays, PlayCircle, Timer, TrendingUp } from "lucide-react";
import heroPhoto from "@/assets/leaderboard-bg.jpg";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SocialLinks } from "@/components/SocialLinks";
import { useLanguage } from "@/contexts/LanguageContext";
import { webPrices } from "@/lib/pricing";

const FEATURES = [
  { key: "f1", icon: PlayCircle },
  { key: "f2", icon: Timer },
  { key: "f3", icon: CalendarDays },
  { key: "f4", icon: TrendingUp },
];

/** Primeira página do site para quem ainda não tem sessão iniciada. */
const Landing = () => {
  const { t, lang } = useLanguage();

  return (
    <div className="mx-auto max-w-5xl px-5 pb-28">
      <header className="flex items-center justify-between gap-3 py-5">
        <p className="font-display text-sm font-bold tracking-wide">
          GK <span className="text-gradient-primary">PERFORMANCE</span> HUB
        </p>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <Link to="/auth">
            <Button size="sm" variant="outline">
              {t("landing.login")}
            </Button>
          </Link>
        </div>
      </header>

      <main className="space-y-20 md:space-y-28">
        <section className="grid items-center gap-8 md:grid-cols-[1.1fr_0.9fr] md:gap-12">
          <div className="space-y-5 md:order-1">
            <h1 className="font-display text-4xl leading-[1.05] md:text-6xl">{t("landing.title")}</h1>
            <p className="max-w-md text-base text-muted-foreground md:text-lg">{t("landing.subtitle")}</p>
            <div className="space-y-3">
              <Link to="/auth?mode=signup" className="block sm:inline-block">
                <Button size="lg" className="w-full shadow-glow sm:w-auto">
                  {t("landing.cta")}
                </Button>
              </Link>
              <p className="max-w-md text-sm text-muted-foreground">{t("landing.trial")}</p>
            </div>
          </div>
          <img
            src={heroPhoto}
            alt=""
            width={1024}
            height={1536}
            className="aspect-[4/5] w-full rounded-3xl object-cover object-[50%_30%] shadow-card ring-1 ring-primary/30 md:order-2"
          />
        </section>

        <section className="space-y-8">
          <h2 className="font-display text-2xl md:text-3xl">{t("landing.how")}</h2>
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {FEATURES.map(({ key, icon: Icon }) => (
              <li key={key} className="flex gap-4">
                <Icon className="mt-0.5 h-7 w-7 flex-shrink-0 text-primary" aria-hidden />
                <div className="space-y-1">
                  <h3 className="font-display text-lg">{t(`landing.${key}.title`)}</h3>
                  <p className="text-sm text-muted-foreground">{t(`landing.${key}.desc`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4 rounded-3xl border border-primary/40 bg-primary/5 p-6 md:p-10">
          <h2 className="font-display text-2xl md:text-3xl">{t("landing.price")}</h2>
          <p className="max-w-xl text-muted-foreground">{t("landing.priceDesc", webPrices(lang))}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/auth?mode=signup">
              <Button size="lg" className="w-full sm:w-auto">
                {t("landing.cta")}
              </Button>
            </Link>
            <Link to="/pricing">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                {t("auth.seePricing")}
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="mt-16 space-y-5 border-t border-border/60 pt-8">
        <SocialLinks />
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <Link to="/terms" className="hover:text-foreground hover:underline">
            {t("auth.terms")}
          </Link>
          <Link to="/privacy" className="hover:text-foreground hover:underline">
            {t("auth.privacyPolicy")}
          </Link>
          <Link to="/refund" className="hover:text-foreground hover:underline">
            {t("pricing.refundPolicy")}
          </Link>
          <a href="mailto:gkperformancehub.pt@gmail.com" className="hover:text-foreground hover:underline">
            gkperformancehub.pt@gmail.com
          </a>
        </nav>
      </footer>
    </div>
  );
};

export default Landing;
