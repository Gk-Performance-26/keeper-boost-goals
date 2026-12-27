import { Instagram, Youtube } from "lucide-react";

const TikTok = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.84a8.16 8.16 0 0 0 4.77 1.52V6.93a4.85 4.85 0 0 1-1.84-.24z" />
  </svg>
);

const LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/gkperformance.hub", icon: <Instagram className="h-5 w-5" /> },
  { label: "TikTok", href: "https://www.tiktok.com/@gk.performancehub", icon: <TikTok /> },
  { label: "YouTube", href: "https://www.youtube.com/channel/UCRFTMlmJ3_ctrbBCcfTRD7Q", icon: <Youtube className="h-5 w-5" /> },
];

export function SocialLinks() {
  return (
    <div className="flex items-center gap-3">
      {LINKS.map(({ label, href, icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-card/80 backdrop-blur border border-border/60 text-foreground hover:text-primary transition-colors shadow-card"
        >
          {icon}
        </a>
      ))}
    </div>
  );
}
