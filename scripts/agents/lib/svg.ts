import type { Category, ImageMotif, PipelineItem } from "./types";
import { imageMotifs } from "./types";

type Theme = { bg: [string, string, string]; ink: string; accent: string; soft: string };
type SvgOptions = { motif?: ImageMotif; keywords?: string[] };

const themes: Record<Category, Theme> = {
  politics: { bg: ["#d8e1ea", "#718399", "#263648"], ink: "#172333", accent: "#4a607a", soft: "#eef3f7" },
  tech: { bg: ["#08111f", "#0aa9c7", "#6df6ff"], ink: "#071018", accent: "#28d9ff", soft: "#dffbff" },
  finance: { bg: ["#10251d", "#2f8b57", "#d5a837"], ink: "#102018", accent: "#f3c84d", soft: "#e7f5da" },
  health: { bg: ["#3a1720", "#d75e61", "#ffd2bf"], ink: "#2b1217", accent: "#ff8f7c", soft: "#fff0e8" },
  science: { bg: ["#140f27", "#4e2b86", "#b79cff"], ink: "#100b21", accent: "#9c7cff", soft: "#eee8ff" },
  entertainment: { bg: ["#361224", "#f06c93", "#ffb25d"], ink: "#2a0d1a", accent: "#ff8a5f", soft: "#ffe6ed" },
  society: { bg: ["#202427", "#737b7f", "#d7dbd8"], ink: "#1d2224", accent: "#8e9a98", soft: "#f1f2ed" },
  history: { bg: ["#2d2118", "#936b43", "#dac39b"], ink: "#241a13", accent: "#b88650", soft: "#efe2c8" },
  ai_image: { bg: ["#15112e", "#7448ff", "#11d9d0"], ink: "#10102a", accent: "#30f0dc", soft: "#efeaff" },
};

const categoryMotif: Record<Category, ImageMotif> = {
  politics: "government",
  tech: "screen",
  finance: "chart",
  health: "hospital",
  science: "globe",
  entertainment: "film",
  society: "crowd",
  history: "book",
  ai_image: "ai_chip",
};

const W = 1200;
const H = 675;

export function renderIllustrationSvg(item: PipelineItem, index: number, options: SvgOptions = {}): string {
  const motif = isMotif(options.motif) ? options.motif : isMotif(item.imageMotif) ? item.imageMotif : categoryMotif[item.category];
  const seed = hash(`${item.title}|${item.category}|${motif}|${index}`);
  const rand = mulberry(seed);
  const theme = themes[item.category] ?? themes.society;
  const words = cleanKeywords(options.keywords ?? item.imageKeywords, item).slice(0, 2);
  const angle = Math.round(-7 + rand() * 14);
  const iconX = Math.round(535 + rand() * 130);
  const iconY = Math.round(300 + rand() * 70);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Training editorial illustration, not news evidence">`,
    defs(seed, theme),
    `<rect width="${W}" height="${H}" fill="url(#bg-${seed})"/>`,
    `<rect width="${W}" height="${H}" fill="url(#grain-${seed})" opacity="0.42"/>`,
    collage(rand, theme),
    keywordText(words, rand, theme),
    `<g id="motif-${motif}" transform="translate(${iconX} ${iconY}) rotate(${angle}) scale(2.35)" color="${theme.ink}" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none">`,
    icon(motif, theme),
    "</g>",
    `<text x="58" y="625" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="${theme.soft}" opacity="0.55">Training illustration, not news evidence</text>`,
    "</svg>",
  ].join("\n");
}

function defs(seed: number, theme: Theme): string {
  return [
    "<defs>",
    `<linearGradient id="bg-${seed}" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="${theme.bg[0]}"/><stop offset="55%" stop-color="${theme.bg[1]}"/><stop offset="100%" stop-color="${theme.bg[2]}"/>`,
    "</linearGradient>",
    `<filter id="grain-${seed}" x="-20%" y="-20%" width="140%" height="140%">`,
    `<feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="3" seed="${seed % 997}"/>`,
    '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 0.13"/></feComponentTransfer>',
    "</filter>",
    "</defs>",
  ].join("\n");
}

function collage(rand: () => number, t: Theme): string {
  const blocks = [0, 1, 2, 3].map((i) => {
    const x = Math.round(-110 + rand() * 940);
    const y = Math.round(35 + rand() * 455);
    const w = Math.round(330 + rand() * 410);
    const h = Math.round(45 + rand() * 210);
    const r = Math.round(-24 + rand() * 48);
    const fill = i % 2 ? t.ink : i === 2 ? t.accent : t.soft;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" transform="rotate(${r} ${x + w / 2} ${y + h / 2})" fill="${fill}" opacity="${0.12 + rand() * 0.22}"/>`;
  });
  const dots = Array.from({ length: 54 }, (_, i) => {
    const x = 72 + (i % 18) * 24;
    const y = 420 + Math.floor(i / 18) * 24;
    return `<circle cx="${x}" cy="${y}" r="4" fill="${t.soft}" opacity="0.28"/>`;
  });
  return `<g>${blocks.join("")}${dots.join("")}<polygon points="0,0 0,70 118,42 240,77 380,34 520,65 710,28 900,62 1200,24 1200,0" fill="#fff" opacity="0.18"/></g>`;
}

function keywordText(words: string[], rand: () => number, t: Theme): string {
  return words
    .map((word, i) => {
      const x = i === 0 ? 54 + rand() * 110 : 650 + rand() * 90;
      const y = i === 0 ? 185 + rand() * 90 : 565 - rand() * 80;
      const rot = Math.round((i === 0 ? -10 : 8) + rand() * 8);
      return `<text x="${Math.round(x)}" y="${Math.round(y)}" transform="rotate(${rot} ${Math.round(x)} ${Math.round(y)})" font-family="Arial Black, Arial, sans-serif" font-size="${i === 0 ? 78 : 62}" font-weight="900" letter-spacing="0" fill="${t.soft}" opacity="0.24">${esc(word.toUpperCase())}</text>`;
    })
    .join("\n");
}

function icon(m: ImageMotif, t: Theme): string {
  const fill = `fill="${t.soft}" opacity="0.18"`;
  switch (m) {
    case "ballot": return `<rect x="-78" y="-20" width="156" height="98" ${fill}/><path d="M-58 -20h116v-48H-58zM-18 -71l25 23 48-58"/><path d="M-35 25h70"/>`;
    case "vote": return `<circle cx="0" cy="0" r="78" ${fill}/><path d="M-54 2l34 34 78-86"/>`;
    case "government": return columns("M-90 -50h180M-68 -50v98M-22 -50v98M22 -50v98M68 -50v98M-94 48H94M-78 -50L0 -96l78 46");
    case "court": return columns("M-92 -52H92M-60 -52v96M0 -52v96M60 -52v96M-95 44H95M-46 -78H46M0 -104v52");
    case "gavel": return `<path d="M-54 -62l58 58M-20 -96l88 88M-70 -46l88 88M28 32l84 84M-88 88h106"/>`;
    case "money": return `<rect x="-92" y="-55" width="184" height="110" rx="10" ${fill}/><path d="M-62 -22c24 0 24-18 48-18s24 18 48 18 24-18 48-18M-62 28c24 0 24-18 48-18s24 18 48 18 24-18 48-18"/><circle cx="0" cy="0" r="31"/>`;
    case "chart": return `<path d="M-88 70V-68M-88 70H90"/><rect x="-58" y="16" width="28" height="54" ${fill}/><rect x="-8" y="-20" width="28" height="90" ${fill}/><rect x="42" y="-56" width="28" height="126" ${fill}/>`;
    case "bank": return columns("M-98 -42H98M-76 -42v92M-26 -42v92M26 -42v92M76 -42v92M-102 50H102M-88 -42L0 -92l88 50");
    case "vaccine": return `<path d="M-76 78L78 -76M28 -96l68 68M-22 -74l96 96M-54 32l36 36M-12 -38l50 50M-94 96l32-32"/>`;
    case "hospital": return `<rect x="-78" y="-80" width="156" height="160" rx="8" ${fill}/><path d="M0 -46v92M-46 0h92M-94 80H94"/>`;
    case "virus": return `<circle cx="0" cy="0" r="55" ${fill}/><path d="M0 -102v34M0 68v34M-102 0h34M68 0h34M-72 -72l25 25M47 47l25 25M72 -72L47 -47M-47 47l-25 25"/><circle cx="-22" cy="-12" r="4" fill="currentColor"/><circle cx="24" cy="18" r="4" fill="currentColor"/>`;
    case "globe": return `<circle cx="0" cy="0" r="82" ${fill}/><path d="M-82 0H82M0 -82c31 38 31 126 0 164M0 -82c-31 38-31 126 0 164M-64 -45c40 16 88 16 128 0M-64 45c40-16 88-16 128 0"/>`;
    case "war": return `<path d="M-82 56L58 -84M-58 -84L82 56M-44 70h88M0 -98l18 38 42 6-31 28 8 41L0-5l-37 20 8-41-31-28 42-6z"/>`;
    case "flag": return `<path d="M-68 92V-92M-68 -82H62l-18 42 18 42H-68"/>`;
    case "satellite": return `<rect x="-32" y="-22" width="64" height="44" ${fill}/><path d="M-42 -32l-66-34M42 32l66 34M-108 -66l-28 54M108 66l28-54M0 22v60M-28 84h56M54 -54c36 28 54 58 54 90"/>`;
    case "rocket": return `<path d="M0 -104c45 38 58 96 28 150H-28C-58 -8 -45 -66 0 -104zM-28 26l-42 42M28 26l42 42M0 46v54"/><circle cx="0" cy="-44" r="20" ${fill}/>`;
    case "ai_chip": return `<rect x="-62" y="-62" width="124" height="124" rx="14" ${fill}/><path d="M-98 -36h36M-98 0h36M-98 36h36M62 -36h36M62 0h36M62 36h36M-36 -98v36M0 -98v36M36 -98v36M-36 62v36M0 62v36M36 62v36"/><path d="M-28 28V-20c0-34 56-34 56 0v48M-28 4h56"/>`;
    case "robot": return `<rect x="-70" y="-50" width="140" height="108" rx="18" ${fill}/><path d="M0 -50v-40M-42 92h84M-30 58v34M30 58v34"/><circle cx="-30" cy="-4" r="7" fill="currentColor"/><circle cx="30" cy="-4" r="7" fill="currentColor"/><path d="M-30 30h60"/>`;
    case "screen": return `<rect x="-92" y="-66" width="184" height="118" rx="10" ${fill}/><path d="M-34 86h68M0 52v34M-52 -20h104"/>`;
    case "camera": return `<rect x="-88" y="-44" width="176" height="112" rx="16" ${fill}/><path d="M-48 -44l20-32h56l20 32"/><circle cx="0" cy="12" r="36"/>`;
    case "microphone": return `<rect x="-34" y="-92" width="68" height="118" rx="34" ${fill}/><path d="M-70 -12c0 48 32 78 70 78s70-30 70-78M0 66v42M-42 108h84"/>`;
    case "fire": return `<path d="M0 90c-54-22-74-78-36-126 3 30 19 38 36 10 13-22 9-47-4-74 70 42 91 133 4 190z" ${fill}/><path d="M0 90c-28-24-28-55 0-91 28 36 28 67 0 91z"/>`;
    case "storm": return `<path d="M-78 6c-4-44 48-64 72-34 22-42 88-14 78 34 31 2 39 54-2 60H-78c-44-2-38-58 0-60z" ${fill}/><path d="M6 54l-30 64 58-48M34 70H-8"/>`;
    case "trophy": return `<path d="M-54 -72H54v38c0 52-22 78-54 78s-54-26-54-78zM-54 -52h-42c2 43 18 60 45 63M54 -52h42c-2 43-18 60-45 63M0 44v38M-50 82h100"/>`;
    case "film": return `<rect x="-88" y="-66" width="176" height="132" rx="6" ${fill}/><path d="M-44 -66v132M44 -66v132M-88 -22h176M-88 22h176"/><path d="M-70 -46h16M54 -46h16M-70 46h16M54 46h16"/>`;
    case "music": return `<path d="M-18 42V-80l92-24V22"/><circle cx="-48" cy="50" r="30" ${fill}/><circle cx="44" cy="30" r="30" ${fill}/>`;
    case "book": return `<path d="M0 -56c-30-24-62-24-96-8V76c34-16 66-16 96 8 30-24 62-24 96-8V-64c-34-16-66-16-96 8zM0 -56v140"/>`;
    case "building": return `<rect x="-88" y="-70" width="58" height="150" ${fill}/><rect x="-12" y="-100" width="58" height="180" ${fill}/><rect x="64" y="-42" width="58" height="122" ${fill}/><path d="M-104 80h240M-70 -36h20M6 -66h20M82 -8h20M-70 6h20M6 -24h20M82 34h20"/>`;
    case "car": return `<path d="M-86 26l22-58H42l42 58v42H-86z" ${fill}/><path d="M-50 26h96M-64 68h-4M64 68h4"/><circle cx="-46" cy="68" r="20"/><circle cx="50" cy="68" r="20"/>`;
    case "plane": return `<path d="M-102 10L94 -74 38 92 -8 22 -70 60z" ${fill}/><path d="M94 -74L-8 22"/>`;
    case "ship": return `<path d="M-100 18H96L62 74H-70z" ${fill}/><path d="M-38 18v-82H42l36 82M-38 -28h80M-96 96c28-16 54-16 82 0 28 16 54 16 82 0 22-13 43-15 64-5"/>`;
    case "sports_ball": return `<circle cx="0" cy="0" r="82" ${fill}/><path d="M-66 -48c34 18 98 18 132 0M-66 48c34-18 98-18 132 0M0 -82c-24 42-24 122 0 164M-82 0H82"/>`;
    case "crowd": return `<circle cx="-58" cy="-38" r="28" ${fill}/><circle cx="0" cy="-52" r="32" ${fill}/><circle cx="58" cy="-38" r="28" ${fill}/><path d="M-98 66c8-42 34-64 72-64M-54 80c7-56 40-84 54-84s47 28 54 84M26 2c38 0 64 22 72 64"/>`;
    case "megaphone": return `<path d="M-92 10h42L72 -58V70L-50 10v56h-42z" ${fill}/><path d="M78 -8h40M78 34l34 24M78 -50l34-24"/>`;
    case "magnifier": return `<circle cx="-20" cy="-20" r="64" ${fill}/><path d="M28 28l66 66"/>`;
  }
}

function columns(path: string): string {
  return `<path d="${path}"/>`;
}

function cleanKeywords(value: unknown, item: PipelineItem): string[] {
  const words = Array.isArray(value) ? value.map((v) => esc(String(v).toLowerCase().replace(/[^a-z0-9 -]/g, "").trim())).filter(Boolean) : [];
  if (words.length > 0) return words;
  return item.category === "finance" ? ["market", "chart"] : item.category === "health" ? ["health", "care"] : [item.category.replace("_", " "), "news"];
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[ch] ?? ch));
}

function isMotif(value: unknown): value is ImageMotif {
  return imageMotifs.includes(value as ImageMotif);
}

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
