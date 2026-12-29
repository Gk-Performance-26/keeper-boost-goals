import type { ReactNode } from "react";
import type { SituationId } from "@/lib/game";
import { useLanguage } from "@/contexts/LanguageContext";

/*
 * Desenhos do campo visto de cima, com a baliza em baixo. Em todos eles:
 * azul cheio = a pessoa; azul escuro = colegas; branco vazio = adversários; ponto branco = bola;
 * tracejado roxo = caminho da bola; tracejado azul = caminho do guarda-redes.
 */
const LINE = "hsl(245 20% 40%)";
const WHITE = "hsl(var(--foreground))";
const FLIGHT = "hsl(var(--primary-glow))";
const YOU = "hsl(var(--skill-onev1))";
const TEAM = "hsl(217 95% 70%)";
const TEAM_DARK = "hsl(217 55% 28%)";
const ZONE = "hsl(var(--primary) / 0.32)";

type Point = { x: number; y: number };

export function PitchIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M12 4v16" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/* Cartões da entrada do separador */

const SECTION_ART = {
  situations: (
    <>
      <path d="M4 88H132M20 88V18H116V88M44 88V60H92V88" />
      <path d="M68 14 54 88H82Z" fill={ZONE} stroke="none" />
      <path d="M54 88H82" stroke={WHITE} strokeWidth={4} />
      <circle cx="68" cy="14" r="5" fill={WHITE} stroke="none" />
      <circle cx="68" cy="52" r="9" fill={YOU} stroke="none" />
    </>
  ),
  tips: (
    <>
      <path d="M14 74 38 30 64 70 90 28 112 58" stroke={FLIGHT} strokeWidth={2.5} strokeDasharray="5 5" />
      <path d="m38 6 8 15H30ZM64 76l8 15H56ZM90 4l8 15H82Z" fill="hsl(32 95% 62%)" stroke="none" />
      <circle cx="14" cy="76" r="9" fill={YOU} stroke="none" />
      <circle cx="118" cy="66" r="5" fill={WHITE} stroke="none" />
    </>
  ),
  matchDay: (
    <>
      <rect x="4" y="8" width="128" height="80" rx="3" />
      <path d="M68 8V88M4 28H24V68H4M132 28H112V68H132" />
      <circle cx="68" cy="48" r="14" />
      <path d="M4 38V58M132 38V58" stroke={WHITE} strokeWidth={4} />
      <circle cx="16" cy="48" r="9" fill={YOU} stroke="none" />
      <circle cx="68" cy="48" r="5" fill={WHITE} stroke="none" />
    </>
  ),
};

export function SectionArt({ section, className }: { section: keyof typeof SECTION_ART; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 136 96" fill="none" stroke={LINE} strokeWidth={1.5} className={className}>
      {SECTION_ART[section]}
    </svg>
  );
}

/* Miniaturas da lista de situações */

const Dots = ({ at, color }: { at: Point[]; color: string }) => (
  <>
    {at.map(({ x, y }) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="4.2" stroke={color} strokeWidth={1.8} />
    ))}
  </>
);
const MiniBall = ({ x, y }: Point) => <circle cx={x} cy={y} r="4" fill={WHITE} stroke="none" />;
const MiniYou = ({ x, y }: Point) => <circle cx={x} cy={y} r="6" fill={YOU} stroke="none" />;
const MiniFlight = ({ d }: { d: string }) => <path d={d} stroke={FLIGHT} strokeWidth={2} strokeDasharray="4 4" />;

const THUMBS: Record<SituationId, ReactNode> = {
  onev1: (
    <>
      <path d="M75 12 63 58H87Z" fill={ZONE} stroke="none" />
      <MiniBall x={75} y={12} />
      <MiniYou x={75} y={36} />
    </>
  ),
  crosses: (
    <>
      <MiniFlight d="M12 32Q50 2 91 30" />
      <MiniBall x={10} y={34} />
      <MiniYou x={82} y={45} />
    </>
  ),
  corners: (
    <>
      <MiniFlight d="M142 54Q118 14 84 32" />
      <Dots at={[{ x: 62, y: 33 }, { x: 78, y: 25 }, { x: 95, y: 37 }]} color={WHITE} />
      <MiniBall x={143} y={55} />
      <MiniYou x={75} y={49} />
    </>
  ),
  freekicks: (
    <>
      <MiniFlight d="M112 6Q74 14 66 54" />
      <Dots at={[{ x: 92, y: 25 }, { x: 101, y: 28 }, { x: 110, y: 31 }]} color={TEAM} />
      <MiniBall x={114} y={6} />
      <MiniYou x={80} y={50} />
    </>
  ),
  penalties: (
    <>
      <path d="M61 14Q75 2 89 14" />
      <MiniFlight d="M73 30 64 55M77 30 86 55" />
      <MiniBall x={75} y={26} />
      <MiniYou x={75} y={53} />
    </>
  ),
  feet: (
    <>
      <MiniFlight d="M68 42 22 26M75 38V16M82 42 128 26" />
      <Dots at={[{ x: 16, y: 24 }, { x: 75, y: 9 }, { x: 134, y: 24 }]} color={TEAM} />
      <MiniYou x={75} y={47} />
      <MiniBall x={84} y={50} />
    </>
  ),
};

export function SituationThumb({ id, className }: { id: SituationId; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 150 62" fill="none" stroke={LINE} strokeWidth={1.5} className={className}>
      <path d="M4 58H146M25 58V14H125V58M50 58V42H100V58" />
      <path d="M63 58H87" stroke={WHITE} strokeWidth={3} />
      {THUMBS[id]}
    </svg>
  );
}

/* Desenho grande de cada situação */

const You = ({ x, y }: Point) => <circle cx={x} cy={y} r="11" fill={YOU} stroke={WHITE} strokeWidth={2} />;
const Start = ({ x, y }: Point) => <circle cx={x} cy={y} r="8" stroke={TEAM} strokeWidth={2} />;
const Mate = ({ x, y }: Point) => <circle cx={x} cy={y} r="8" fill={TEAM_DARK} stroke={TEAM} strokeWidth={2} />;
const Rival = ({ x, y }: Point) => <circle cx={x} cy={y} r="8" stroke={WHITE} strokeWidth={2.5} />;
const Ball = ({ x, y }: Point) => <circle cx={x} cy={y} r="5" fill={WHITE} stroke="none" />;
const Flight = ({ d }: { d: string }) => <path d={d} stroke={FLIGHT} strokeWidth={2.5} strokeDasharray="6 6" />;
const Move = ({ d }: { d: string }) => <path d={d} stroke={TEAM} strokeWidth={2.5} strokeDasharray="5 5" />;
const Label = ({ x, y, team, end, children }: Point & { team?: boolean; end?: boolean; children: ReactNode }) => (
  <text
    x={x}
    y={y}
    fill={team ? "hsl(217 95% 80%)" : WHITE}
    stroke="none"
    fontSize="12"
    fontWeight="600"
    textAnchor={end ? "end" : "start"}
  >
    {children}
  </text>
);

export function SituationDiagram({ id, className }: { id: SituationId; className?: string }) {
  const { t } = useLanguage();
  const you = t("game.you");
  const striker = t("game.striker");

  const scenes: Record<SituationId, ReactNode> = {
    onev1: (
      <>
        <path d="M174 30 142 176H206Z" fill={ZONE} stroke="none" />
        <Move d="M174 156V112" />
        <Start x={174} y={164} />
        <You x={174} y={98} />
        <Rival x={174} y={16} />
        <Ball x={174} y={34} />
        <Label x={194} y={102} team>{you}</Label>
        <Label x={190} y={21}>{striker}</Label>
      </>
    ),
    crosses: (
      <>
        <Flight d="M42 78Q112 6 190 90" />
        <Move d="M178 156 194 122" />
        <Rival x={24} y={88} />
        <Rival x={232} y={100} />
        <Ball x={38} y={82} />
        <Start x={174} y={164} />
        <You x={198} y={108} />
        <Ball x={196} y={92} />
        <Label x={176} y={112} team end>{you}</Label>
        <Label x={222} y={84}>{striker}</Label>
      </>
    ),
    corners: (
      <>
        <Flight d="M324 164Q276 40 190 92" />
        <Rival x={140} y={98} />
        <Mate x={140} y={118} />
        <Rival x={182} y={98} />
        <Mate x={196} y={114} />
        <Rival x={232} y={102} />
        <Mate x={232} y={122} />
        <Ball x={328} y={170} />
        <You x={174} y={156} />
        <Label x={154} y={160} team end>{you}</Label>
        <Label x={124} y={122} team end>{t("game.defenders")}</Label>
      </>
    ),
    freekicks: (
      <>
        <path d="M252 26 206 176H176Z" fill="hsl(217 95% 62% / 0.25)" stroke="none" />
        <path d="M252 26 176 176H142Z" fill={ZONE} stroke="none" />
        {[0, 1, 2].map((n) => (
          <circle key={n} cx={210 + n * 8} cy={104 + n * 3.5} r="6" fill={TEAM_DARK} stroke={TEAM} strokeWidth={2} />
        ))}
        <Rival x={265} y={14} />
        <Ball x={252} y={26} />
        <You x={163} y={158} />
        <Label x={242} y={114} team>{t("game.wall")}</Label>
        <Label x={142} y={162} team end>{you}</Label>
      </>
    ),
    penalties: (
      <>
        <path d="M116 44A73 73 0 0 1 232 44" />
        <Flight d="M172 94 148 170M176 94 200 170" />
        <Rival x={164} y={64} />
        <Ball x={174} y={86} />
        <You x={174} y={168} />
        <Label x={214} y={170} team>{you}</Label>
        <Label x={148} y={68} end>{striker}</Label>
      </>
    ),
    feet: (
      <>
        <Flight d="M160 138 84 98M176 128 198 40M190 138 266 98" />
        <Mate x={76} y={94} />
        <Mate x={200} y={30} />
        <Mate x={274} y={94} />
        <Rival x={156} y={88} />
        <You x={174} y={146} />
        <Ball x={190} y={152} />
        <Label x={206} y={160} team>{you}</Label>
        <Label x={214} y={34} team>{t("game.mate")}</Label>
        <Label x={142} y={84} end>{striker}</Label>
      </>
    ),
  };

  return (
    <svg aria-hidden viewBox="0 0 348 190" fill="none" stroke={LINE} strokeWidth={1.5} className={className}>
      <path d="M12 176H336M56 176V44H292V176M116 176V128H232V176" />
      <path d="M142 176H206" stroke={WHITE} strokeWidth={4} />
      {scenes[id]}
    </svg>
  );
}
