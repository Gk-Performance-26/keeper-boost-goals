import { NavLink } from "react-router-dom";
import { Home, Dumbbell, BarChart3, User } from "lucide-react";
import { PitchIcon } from "@/components/game/diagrams";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";

export function BottomNav() {
  const { t } = useLanguage();
  const items = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/trainings", label: t("nav.trainings"), icon: Dumbbell },
    { to: "/game", label: t("nav.game"), icon: PitchIcon },
    { to: "/progress", label: t("nav.progress"), icon: BarChart3 },
    { to: "/profile", label: t("nav.profile"), icon: User },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/50 bg-card/80 backdrop-blur-lg"
      style={{
        paddingBottom: "max(1.25rem, var(--safe-bottom))",
        paddingTop: "0.625rem",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn("h-5 w-5 transition-transform", isActive && "scale-110")} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
