import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

export type DestinationArtKey = "nice" | "lyon" | "bordeaux" | "marseille" | "strasbourg" | "toulouse";

/** Flat scenes in the blue palette (tokens only, tints by opacity). One viewBox, same horizon, same sun. */
const SCENES: Record<DestinationArtKey, ReactNode> = {
  nice: (
    <>
      <rect y="120" width="320" height="80" fill="var(--primary)" fillOpacity=".3" />
      <path d="M0 150 Q 40 140 80 150 T 160 150 T 240 150 T 320 150" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 176 Q 40 166 80 176 T 160 176 T 240 176 T 320 176" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" strokeOpacity=".7" />
      <path d="M0 122 L320 112 L320 122 Z" fill="var(--surface)" />
      <g fill="var(--primary)" fillOpacity=".55">
        <rect x="22" y="76" width="36" height="42" /><rect x="62" y="64" width="30" height="54" /><rect x="96" y="82" width="40" height="36" />
        <rect x="190" y="70" width="34" height="46" /><rect x="228" y="84" width="38" height="32" /><rect x="270" y="72" width="30" height="42" />
      </g>
      <path d="M140 118 C 140 96 180 96 180 118 Z" fill="var(--primary-dark)" />
    </>
  ),
  lyon: (
    <>
      <path d="M0 200 L0 110 Q 60 60 130 100 Q 200 140 250 90 Q 290 60 320 90 L320 200 Z" fill="var(--primary)" fillOpacity=".25" />
      <path d="M0 200 L0 150 Q 80 120 160 150 Q 240 180 320 140 L320 200 Z" fill="var(--primary)" fillOpacity=".5" />
      <rect y="168" width="320" height="32" fill="var(--primary-dark)" fillOpacity=".8" />
      <path d="M0 182 Q 40 176 80 182 T 160 182 T 240 182 T 320 182" fill="none" stroke="var(--surface)" strokeWidth="2.5" strokeLinecap="round" />
      <g fill="var(--primary-dark)">
        <rect x="72" y="74" width="48" height="22" />
        <rect x="68" y="56" width="10" height="22" /><rect x="114" y="56" width="10" height="22" />
        <path d="M68 56 L73 46 L78 56 Z M114 56 L119 46 L124 56 Z" />
        <path d="M84 74 Q 96 56 108 74 Z" />
      </g>
    </>
  ),
  bordeaux: (
    <>
      <rect y="116" width="320" height="84" fill="var(--primary)" fillOpacity=".3" />
      <rect x="20" y="96" width="280" height="14" fill="var(--primary-dark)" />
      <rect x="20" y="86" width="280" height="4" fill="var(--primary-dark)" />
      <g fill="var(--primary-dark)">
        <path d="M30 110 h44 v18 a22 22 0 0 1 -44 0 Z" /><path d="M80 110 h44 v18 a22 22 0 0 1 -44 0 Z" /><path d="M130 110 h44 v18 a22 22 0 0 1 -44 0 Z" />
        <path d="M180 110 h44 v18 a22 22 0 0 1 -44 0 Z" /><path d="M230 110 h44 v18 a22 22 0 0 1 -44 0 Z" />
      </g>
      <g fill="var(--info-bg)">
        <path d="M38 110 h28 v18 a14 14 0 0 1 -28 0 Z" /><path d="M88 110 h28 v18 a14 14 0 0 1 -28 0 Z" /><path d="M138 110 h28 v18 a14 14 0 0 1 -28 0 Z" />
        <path d="M188 110 h28 v18 a14 14 0 0 1 -28 0 Z" /><path d="M238 110 h28 v18 a14 14 0 0 1 -28 0 Z" />
      </g>
      <path d="M0 160 Q 40 154 80 160 T 160 160 T 240 160 T 320 160" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 184 Q 40 178 80 184 T 160 184 T 240 184 T 320 184" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" strokeOpacity=".7" />
    </>
  ),
  marseille: (
    <>
      <rect y="132" width="320" height="68" fill="var(--primary)" fillOpacity=".3" />
      <path d="M0 156 Q 40 150 80 156 T 160 156 T 240 156 T 320 156" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 182 Q 40 176 80 182 T 160 182 T 240 182 T 320 182" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" strokeOpacity=".7" />
      <path d="M40 134 Q 110 60 180 100 Q 240 124 260 134 Z" fill="var(--primary)" fillOpacity=".5" />
      <g fill="var(--primary-dark)">
        <rect x="104" y="52" width="26" height="40" />
        <path d="M104 52 Q 117 34 130 52 Z" />
        <rect x="114" y="22" width="6" height="16" /><rect x="110" y="28" width="14" height="4" />
        <rect x="92" y="86" width="50" height="14" />
      </g>
    </>
  ),
  toulouse: (
    <>
      <rect y="150" width="320" height="50" fill="var(--primary)" fillOpacity=".3" />
      <path d="M0 176 Q 40 170 80 176 T 160 176 T 240 176 T 320 176" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" />
      <g fill="var(--primary-dark)">
        <rect x="40" y="96" width="140" height="54" />
        <rect x="190" y="50" width="30" height="100" />
        <path d="M190 50 L205 28 L220 50 Z" />
      </g>
      <g fill="var(--info-bg)">
        <path d="M52 150 v-24 a10 10 0 0 1 20 0 v24 Z" /><path d="M84 150 v-24 a10 10 0 0 1 20 0 v24 Z" /><path d="M116 150 v-24 a10 10 0 0 1 20 0 v24 Z" /><path d="M148 150 v-24 a10 10 0 0 1 20 0 v24 Z" />
        <rect x="198" y="68" width="14" height="22" />
      </g>
      <rect x="236" y="100" width="48" height="50" fill="var(--primary)" fillOpacity=".55" />
    </>
  ),
  strasbourg: (
    <>
      <rect y="152" width="320" height="48" fill="var(--primary)" fillOpacity=".3" />
      <path d="M0 176 Q 40 170 80 176 T 160 176 T 240 176 T 320 176" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" />
      <g fill="var(--primary)" fillOpacity=".55">
        <path d="M10 152 v-34 l22 -18 l22 18 v34 Z" /><path d="M58 152 v-28 l20 -16 l20 16 v28 Z" />
        <path d="M232 152 v-32 l24 -20 l24 20 v32 Z" />
      </g>
      <g fill="var(--primary-dark)">
        <rect x="124" y="70" width="64" height="82" />
        <rect x="156" y="40" width="24" height="34" />
        <path d="M159 40 L168 4 L177 40 Z" />
        <rect x="132" y="56" width="16" height="18" />
      </g>
      <g fill="var(--info-bg)">
        <rect x="136" y="92" width="10" height="22" /><rect x="164" y="92" width="10" height="22" />
      </g>
    </>
  ),
};

/** Destination illustration. Decorative: the card text carries the meaning. */
export function DestinationArt({ scene }: { scene: DestinationArtKey }) {
  return (
    <svg className="dest-art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true">
      <rect width="320" height="200" fill="var(--info-bg)" />
      <circle cx="272" cy="40" r="20" fill="var(--surface)" />
      {SCENES[scene]}
    </svg>
  );
}

export interface DestinationCardProps {
  /** Destination ICAO code: also the photo file name, /destinations/<lowercase code>.jpg. */
  code: string;
  scene: DestinationArtKey;
  title: string;
  detail: string;
  to: string;
  state?: unknown;
}

/** Link card with an illustration. A real photo, when present in /public/destinations, covers it. */
export function DestinationCard({ code, scene, title, detail, to, state }: DestinationCardProps) {
  const [photo, setPhoto] = useState(false);
  return (
    <Link to={to} state={state} className="dest-card">
      <span className="dest-media">
        <DestinationArt scene={scene} />
        <img
          className={`dest-photo${photo ? " is-loaded" : ""}`}
          src={`/destinations/${code.toLowerCase()}.jpg`}
          alt=""
          loading="lazy"
          onLoad={() => setPhoto(true)}
          onError={() => setPhoto(false)}
        />
      </span>
      <span className="dest-body">
        <span className="dest-title">{title}</span>
        <span className="dest-detail">{detail}</span>
      </span>
    </Link>
  );
}
