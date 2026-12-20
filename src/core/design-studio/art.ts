import type { WeddingDraft } from "@/core/wedding/catalog";

const svg = (body: string) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1400">' + body + "</svg>";
const rule = (x: number, y: number, end: number, color: string) =>
  '<path d="M' + x + " " + y + "H" + end + '" stroke="' + color + '" stroke-width="2"/>';
const diamond = (x: number, y: number, r: number, color: string) =>
  '<path fill="' + color + '" d="M' + x + " " + (y - r) + "l" + r * .6 + " " + r + "l-" + r * .6 + " " + r + "l-" + r * .6 + " -" + r + 'Z"/>';
const fleck = (x: number, y: number, r: number, color: string) =>
  `<path fill="${color}" d="M${x} ${y-r}q0 ${r} ${r*.68} ${r}q-${r*.68} 0 -${r*.68} ${r}q0 -${r} -${r*.68} -${r}q${r*.68} 0 ${r*.68} -${r}Z"/>`;

function fir(x: number, y: number, rotation: number, scale: number, color: string) {
  const needles = Array.from({ length: 19 }, (_, i) => {
    const distance = 22 + i * 11;
    const length = 42 + Math.sin(i / 6) * 39 - i * 1.8;
    const base = Math.sin(i / 7) * 25;
    return `<path opacity="${.46 + (i % 4) * .14}" d="M${distance} ${base}q${length * .22} ${-length * .37} ${length} ${-length * .77}M${distance} ${base}q${length * .32} ${length * .39} ${length} ${length * .66}"/>`;
  }).join("");
  return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})" stroke="${color}" stroke-width="2.15" fill="none" stroke-linecap="round"><path d="M0 0Q120 38 259 12"/>${needles}</g>`;
}

function bauble(x: number, y: number, r: number, color: string) {
  const curves = [-1, 1].flatMap(sign => [0.31, 0.65, .89].map(width =>
    `<path d="M0 ${-r}Q${sign * r * width * 2} 0 0 ${r}"/>`,
  )).join("");
  return `<g transform="translate(${x} ${y})" fill="none" stroke="${color}">
    <path d="M0 ${-y}V${-r-18}" opacity=".68"/>
    <rect x="-10" y="${-r-17}" width="20" height="18" rx="4" fill="url(#foil)"/>
    <circle r="${r}" fill="#173f34" stroke="url(#foil)" stroke-width="3"/>
    <g stroke="url(#foil)" opacity=".88">${curves}<path d="M${-r} 0Q0 -16 ${r} 0M${-r} 0Q0 16 ${r} 0"/></g>
    </g>`;
}

function emerald(accent: string) {
  return `<defs><linearGradient id="foil" x2="1" y2="1"><stop stop-color="#a67b40"/><stop offset=".42" stop-color="#f5dba2"/><stop offset=".63" stop-color="${accent}"/><stop offset="1" stop-color="#9e733e"/></linearGradient></defs>
    <rect x="36" y="36" width="928" height="1328" rx="5" fill="none" stroke="url(#foil)" stroke-width="2"/>
    <rect x="49" y="49" width="902" height="1302" rx="4" fill="none" stroke="url(#foil)" opacity=".53"/>
    ${bauble(337, 163, 62, accent)}${bauble(514, 255, 102, accent)}${bauble(690, 150, 49, accent)}
    ${fir(47, 84, 24, 1.4, "#648d69")}${fir(78, 62, 52, 1, accent)}${fir(61, 111, 66, 1.17, "#548464")}
    ${fir(954, 75, 157, 1.25, "#608d6e")}${fir(961, 105, 122, .94, accent)}${fir(880, 57, 107, .72, "#548464")}
    ${fir(45, 1350, -35, 1.47, "#638e6f")}${fir(45, 1330, -66, .92, accent)}${fir(87, 1348, -16, 1.08, "#548464")}
    ${fir(958, 1348, 211, 1.38, "#638e6f")}${fir(957, 1325, 240, .92, accent)}${fir(910, 1353, 194, .91, "#548464")}
    ${fleck(500, 975, 21, accent)}${rule(370, 975, 465, accent)}${rule(535, 975, 630, accent)}
    ${[[219,339,14],[774,299,12],[169,446,9],[818,414,10],[426,374,10],[640,362,13],[435,1242,9],[567,1242,9],[500,1208,17]].map(([x,y,r]) => fleck(x,y,r,accent)).join("")}`;
}

function winter(accent: string) {
  return `<rect x="42" y="43" width="916" height="1314" rx="3" fill="none" stroke="${accent}" stroke-width="1.5" opacity=".6"/>
    <path d="M71 1127v52h52M929 1127v52h-52M71 564v-52h52M929 564v-52h-52" stroke="${accent}" stroke-width="2" fill="none"/>
    ${diamond(500, 88, 11, accent)}${diamond(500, 1215, 10, accent)}${rule(406, 1215, 472, accent)}${rule(528, 1215, 594, accent)}`;
}

function memories(accent: string, hasPhoto: boolean) {
  return `<rect x="42" y="44" width="916" height="1312" fill="none" stroke="${accent}" stroke-width="2"/>
    <rect x="53" y="55" width="894" height="1290" fill="none" stroke="${accent}" opacity=".5"/>
    ${[[75,77],[925,77],[75,1324],[925,1324]].map(([x,y]) => fleck(x,y,16,accent)).join("")}
    ${hasPhoto ? '<rect x="73" y="204" width="854" height="650" fill="none" stroke="' + accent + '" stroke-width="2"/>' : `
      <path d="M117 1029V425a383 383 0 01766 0v604" fill="none" stroke="${accent}" opacity=".38"/>
      ${fleck(500, 227, 37, accent)}${fleck(424, 247, 12, accent)}${fleck(576, 247, 12, accent)}
    `}
    ${rule(409, hasPhoto ? 1284 : 1101, 467, accent)}${rule(533, hasPhoto ? 1284 : 1101, 591, accent)}
    ${diamond(500, hasPhoto ? 1284 : 1101, 13, accent)}`;
}

function nordicTree(x: number, y: number, scale: number, color: string) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${color}">
    <path d="M0 0l-79 112 41-8-68 91 60-13-92 104 137-14 139 14-92-104 60 13-68-91 41 8Z"/>
    <path d="M-9 260h18l3 62h-24Z"/>
    <path d="M0 50v199M0 123l-24-19m24 52 44-32m-44 74-65-39m65 68 81-37" stroke="#f5ebd9" stroke-width="4" fill="none" opacity=".72"/>
    </g>`;
}

function nordic(accent: string) {
  const trim = Array.from({ length: 15 }, (_, i) => {
    const x = 105 + i * 56.4;
    return [105, 1296].map(y => diamond(x, y, i % 2 ? 6 : 14, accent)).join("");
  }).join("");
  return `<rect x="58" y="59" width="884" height="1282" fill="none" stroke="${accent}" stroke-width="2"/>
    ${trim}${nordicTree(303, 461, .59, accent)}${nordicTree(500, 325, 1.03, accent)}${nordicTree(696, 461, .59, accent)}
    ${fleck(500, 288, 22, accent)}${fleck(308, 413, 13, accent)}${fleck(708, 413, 13, accent)}
    ${diamond(169, 548, 8, accent)}${diamond(832, 548, 8, accent)}
    ${rule(401, 1090, 599, accent)}`;
}

function midnight(accent: string) {
  const ticks = Array.from({ length: 60 }, (_, i) => `<path d="M500 330v${i % 5 ? 12 : 32}" transform="rotate(${i * 6} 500 665)" opacity="${i % 5 ? .39 : .78}"/>`).join("");
  const corner = "M50 228V109h20V89h20V69h20V49h119M64 228V115h20V95h20V75h20V63h105";
  return `<g fill="none" stroke="${accent}" stroke-width="2">
    <rect x="30" y="30" width="940" height="1340" opacity=".53"/>
    <path d="${corner}"/><path d="${corner}" transform="translate(1000 0) scale(-1 1)"/>
    <path d="${corner}" transform="translate(0 1400) scale(1 -1)"/>
    <path d="${corner}" transform="translate(1000 1400) scale(-1 -1)"/>
    <circle cx="500" cy="665" r="354" opacity=".48"/><circle cx="500" cy="665" r="344" opacity=".24"/>
    <path d="M500 478V404m0 58 35-41" stroke-width="4" stroke-linecap="round"/>
    ${ticks}</g>
    ${diamond(500, 1152, 15, accent)}${rule(320, 1152, 465, accent)}${rule(535, 1152, 680, accent)}
    ${fleck(500, 167, 29, accent)}${fleck(178, 400, 22, accent)}${fleck(818, 399, 22, accent)}`;
}

function golden(accent: string) {
  return `<defs><linearGradient id="ribbon" x2="1" y2="1"><stop stop-color="#a2735a"/><stop offset=".22" stop-color="#ead0a7"/><stop offset=".48" stop-color="#fbecce"/><stop offset=".72" stop-color="#cba477"/><stop offset="1" stop-color="#825244"/></linearGradient></defs>
    <path fill="url(#ribbon)" d="M387-34C846 56 848 202 992 173L1040 80C845 180 877 32 490-50Z"/>
    <path fill="url(#ribbon)" d="M1004 25c-103 54-136 121-120 206 20 107 99 155 44 267 78-64 72-148 40-211C902 170 936 110 1017 73Z"/>
    <path fill="url(#ribbon)" d="M1046 916c-78-1-174 58-175 153-2 92 43 157-30 220-49 42-123 52-194 111h104c54-48 134-63 162-116 38-72 8-169 25-225 10-37 40-63 108-69Z"/>
    <ellipse cx="498" cy="700" rx="456" ry="651" fill="none" stroke="${accent}" opacity=".14"/>
    ${rule(113, 906, 310, accent)}${fleck(129, 228, 25, accent)}${diamond(677, 776, 12, accent)}
    ${fleck(818, 868, 15, accent)}${diamond(776, 1055, 8, accent)}${diamond(703, 1227, 14, accent)}`;
}

function party(accent: string) {
  const dots = Array.from({length: 30}, (_, i) => `<circle cx="${692 + i % 6 * 36}" cy="${716 + Math.floor(i / 6) * 30}" r="${2 + i % 4}" fill="#df95c2" opacity=".66"/>`).join("");
  return `<rect x="43" y="43" width="914" height="1314" rx="5" fill="none" stroke="${accent}" opacity=".52" stroke-width="2" stroke-dasharray="2 7"/>
    <path d="M658 144c123-117 270-97 252-4-15 78-156 127-187 75-24-42 56-125 220-155" fill="none" stroke="#df95c2" stroke-width="3"/>
    <circle cx="844" cy="131" r="45" fill="${accent}"/><circle cx="867" cy="112" r="42" fill="#232049"/>
    ${fleck(762, 193, 18, accent)}${fleck(895, 195, 21, accent)}
    <path d="M650 650l164 7 98 129-168 3Z" fill="#ad548b" opacity=".45"/>${dots}
    ${fleck(780, 678, 23, accent)}${fleck(671, 759, 18, accent)}
    ${rule(86, 876, 914, accent)}${rule(86, 983, 914, accent)}${rule(86, 1198, 914, accent)}
    <path d="M584 877v105m-92 217v109" stroke="${accent}" stroke-width="1" opacity=".65"/>`;
}

function corporate(accent: string, hasLogo: boolean) {
  const arches = Array.from({ length: 12 }, (_, i) => `<path d="M${560 + i * 34} 1400v-${315 + i * 24}a${390 - i * 16} ${390 - i * 16} 0 011 ${-390 + i * 16}"/>`).join("");
  return `<g stroke="${accent}" fill="none"><rect x="47" y="46" width="906" height="1308" opacity=".45"/>
    <g stroke-width="1.7" opacity=".37">${arches}</g>
    <path d="M108 282H893M108 1111H533M892 101v90M847 146h90" stroke-width="1.6" opacity=".72"/>
    ${hasLogo ? "" : '<path d="M112 220l44-74 44 74Zm44 0 44-74 44 74Zm88 0 21-35 21 35ZM110 242h176" stroke-width="2" opacity=".8"/>'}
    </g>${diamond(892, 146, 13, accent)}`;
}

export function studioArtwork(id: string, draft: WeddingDraft, hasPhoto: boolean) {
  const { accent } = draft;
  // All inputs are picker values or trusted template defaults.
  const color = /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#b7925f";
  switch (id) {
    case "emerald-christmas": return svg(emerald(color));
    case "winter-wonderland": return svg(winter(color));
    case "christmas-memories": return svg(memories(color, hasPhoto));
    case "nordic-christmas": return svg(nordic(color));
    case "midnight-2027": return svg(midnight(color));
    case "golden-celebration": return svg(golden(color));
    case "new-years-eve-party": return svg(party(color));
    case "corporate-new-year": return svg(corporate(color, hasPhoto));
    case "christmas-magic": return svg(rule(419, 164, 581, color) + diamond(500, 164, 9, color));
    case "classic-christmas": return svg(rule(365, 554, 477, color) + fleck(500, 554, 13, color) + rule(523, 554, 635, color));
    case "fireworks-celebration": return svg(rule(377, 925, 465, color) + diamond(500, 925, 12, color) + rule(535, 925, 623, color));
    case "new-year-memories": {
      const y = hasPhoto ? 1043 : 882;
      return svg(rule(397, y, 477, color) + fleck(500, y, 13, color) + rule(523, y, 603, color));
    }
    default: return svg("");
  }
}
