import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

export function GameHeader({ title, back }: { title: string; back: string }) {
  const { t } = useLanguage();
  return (
    <header className="flex items-center gap-3">
      <Button asChild size="icon" variant="ghost" className="h-11 w-11 flex-shrink-0 rounded-full bg-muted [&_svg]:size-5">
        <Link to={back} aria-label={t("common.back")}>
          <ChevronLeft />
        </Link>
      </Button>
      <h1 className="font-display text-2xl">{title}</h1>
    </header>
  );
}
