/**
 * Builds HEIC containers with the item layout found in genuine iPhone files: a tiled grid as the primary
 * item, an embedded colour profile shared by the tiles, and auxiliary HDR and depth images.
 * There is no picture data, so only container checks and stubbed decoding can use the result.
 */
type Color = { icc: string } | { nclx: [primaries: number, transfer: number, matrix: number] };
export interface HeicImage { width: number; height: number; color?: Color; bits?: number; tiles?: number; aux?: string }
export interface HeicLayout extends HeicImage { brands?: string[]; extra?: HeicImage[]; sequence?: boolean; exif?: string }

const bytes = (...parts: (string | number[] | Uint8Array)[]) => Uint8Array.from(parts.flatMap(part => typeof part === "string" ? [...part].map(letter => letter.charCodeAt(0)) : [...part]));
const u16 = (value: number) => [value >> 8 & 255, value & 255];
const u32 = (value: number) => [value >>> 24, value >> 16 & 255, value >> 8 & 255, value & 255];
const box = (kind: string, ...parts: Parameters<typeof bytes>) => { const body = bytes(...parts); return bytes(u32(body.length + 8), kind, body); };

/** Only the ICC header fields that identify the data: size, colour space and signature. */
function icc(space: string) {
  const profile = new Uint8Array(132);
  profile.set(u32(132), 0);
  profile.set(bytes("mntr", space, "XYZ "), 12);
  profile.set(bytes("acsp"), 36);
  return profile;
}

export function buildHeic({ brands = ["mif1", "miaf", "MiHB", "heic"], extra = [], sequence = false, exif = "", ...main }: HeicLayout) {
  const properties: Uint8Array[] = [];
  const infos: Uint8Array[] = [];
  const references: Uint8Array[] = [];
  const associations: Uint8Array[] = [];
  let items = 0;
  /** Items share identical properties, as in real files: a one-byte association can only address 127. */
  function indexOf(property: Uint8Array) {
    const known = properties.findIndex(other => other.length === property.length && other.every((value, index) => value === property[index]));
    const index = known < 0 ? properties.push(property) : known + 1;
    if (index > 127) throw new Error("Too many distinct properties for this builder.");
    return 128 | index;
  }
  function item(type: string, own: Uint8Array[]) {
    const id = ++items;
    infos.push(box("infe", [2, 0, 0, 0], u16(id), [0, 0], type, [0]));
    associations.push(bytes(u16(id), [own.length], own.map(indexOf)));
    return id;
  }
  function add({ width, height, color, bits = 8, tiles = 0, aux }: HeicImage) {
    const size = (w: number, h: number) => box("ispe", [0, 0, 0, 0], u32(w), u32(h));
    const config = new Uint8Array(23);
    config[17] = config[18] = bits - 8;
    const colors = !color ? [] : [box("colr", ...("icc" in color ? ["prof", icc(color.icc)] : ["nclx", color.nclx.flatMap(u16), [128]]))];
    const label = aux ? [box("auxC", [0, 0, 0, 0], aux, [0])] : [];
    if (!tiles) return item("hvc1", [box("hvcC", config), size(width, height), ...colors, ...label]);
    const parts = Array.from({ length: tiles }, () => item("hvc1", [box("hvcC", config), size(512, 512), ...colors]));
    const id = item("grid", [size(width, height), ...colors, ...label]);
    references.push(box("dimg", u16(id), u16(parts.length), parts.flatMap(u16)));
    return id;
  }
  const primary = add(main);
  for (const image of extra) references.push(box("auxl", u16(add(image)), u16(1), u16(primary)));
  const meta = box("meta", [0, 0, 0, 0],
    box("pitm", [0, 0, 0, 0], u16(primary)),
    box("iinf", [0, 0, 0, 0], u16(items), ...infos),
    box("iref", [0, 0, 0, 0], ...references),
    box("iprp", box("ipco", ...properties), box("ipma", [0, 0, 0, 0], u32(items), ...associations)));
  return bytes(box("ftyp", "heic", u32(0), ...brands), meta, ...(sequence ? [box("moov", u32(0))] : []), box("mdat", exif, new Uint8Array(32)));
}

export const DISPLAY_P3 = { icc: "RGB " } as const;
/** Layout of an iPhone 15 Pro photo: 24 MP grid with HDR gain map, depth map and tone-mapped alternative. */
export const IPHONE_24MP: HeicLayout = {
  width: 5712, height: 4284, color: DISPLAY_P3, tiles: 45, brands: ["mif1", "MiHB", "MiHE", "MiPr", "miaf", "heic", "tmap"],
  extra: [
    { width: 2856, height: 2142, bits: 8, aux: "urn:com:apple:photo:2020:aux:hdrgainmap" },
    { width: 768, height: 576, bits: 10, color: { icc: "GRAY" }, aux: "urn:mpeg:hevc:2015:auxid:2" },
    { width: 5712, height: 4284, bits: 10, color: { nclx: [12, 16, 6] }, aux: "tone-mapped" },
  ],
};
