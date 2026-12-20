import { artworkSvg } from "./art";
import { fitText,textBaseline } from "./text";
import { premiumLayout } from "./premium";
import { modernBackgroundSvg,modernLayout } from "./modern";
import { drawPhotoSlot,type WeddingPhotos } from "./photos";
import { drawWeddingLayers } from "./layers";
import { drawItineraryRows } from "./itinerary-render";
import { formattedDate, PRINT_SIZES, templateById, type WeddingDraft } from "./catalog";
import { readImageSize } from "@/core/image/image-size";
import type { StudioTemplate } from "@/core/design-studio/templates";

export const DESIGN_SIZES = {
  ...PRINT_SIZES,
  feed: { label: "Instagram portrait · 4:5", width: 1080, height: 1350, mm: [91.44, 114.3], ppi: 300 },
  story: { label: "WhatsApp Status / Instagram Story · 9:16", width: 1080, height: 1920, mm: [91.44, 162.56], ppi: 300 },
  square: { label: "WhatsApp / Instagram square · 1:1", width: 1080, height: 1080, mm: [91.44, 91.44], ppi: 300 },
} as const;
export type DesignSize = keyof typeof DESIGN_SIZES;

let fontLoad: Promise<void> | undefined;
let modernFontLoad:Promise<void>|undefined;
let premiumFontLoad: Promise<void> | undefined;
let monoFontLoad: Promise<void> | undefined;
export async function loadWeddingFonts(premium=false,modern=false): Promise<void> {
  if (!fontLoad) fontLoad = Promise.all([
    new FontFace("WeddingSerif", 'url("/vendor/fonts/v1/PlayfairDisplay-Medium.woff2")', { weight: "500" }).load(),
    new FontFace("WeddingHindi", 'url("/vendor/fonts/v1/Hind-Regular.woff2")').load(),
  ]).then(fonts => { for (const font of fonts) document.fonts.add(font); }).catch(error => { fontLoad = undefined; throw error; });
  await fontLoad;
  if(premium) {
    premiumFontLoad ??= Promise.all([new FontFace("WeddingItalic", 'url("/vendor/fonts/v1/PlayfairDisplay-Italic.woff2")', {style:"italic",weight:"400"}).load(),new FontFace("WeddingSans",'url("/vendor/fonts/v1/Inter-Regular.woff2")').load()]).then(fonts=>{for(const font of fonts)document.fonts.add(font);}).catch(error=>{premiumFontLoad=undefined;throw error;});
    await premiumFontLoad;
  }
  if(modern){
    modernFontLoad ??= Promise.all([new FontFace("WeddingDisplay",'url("/vendor/fonts/v1/Anton-Regular.woff2")').load(),new FontFace("WeddingBold",'url("/vendor/fonts/v1/Inter-SemiBold.woff2")',{weight:"600"}).load()]).then(fonts=>{for(const font of fonts)document.fonts.add(font);}).catch(error=>{modernFontLoad=undefined;throw error;});
    await modernFontLoad;
  }
}
export function releaseCanvas(canvas: HTMLCanvasElement) { canvas.width = 1; canvas.height = 1; }
async function artworkImage(svg: string): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Template artwork could not be loaded.")); image.src = url; });
    return image;
  } finally { URL.revokeObjectURL(url); }
}
const artworkCache=new Map<string,Promise<HTMLImageElement>>();
function premiumArtwork(src:string):Promise<HTMLImageElement> {
 let image=artworkCache.get(src);
 if(!image){ image=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Decorative artwork could not be loaded. Please retry."));img.src=src;}).catch(error=>{artworkCache.delete(src);throw error;});artworkCache.set(src,image); }
 if (artworkCache.size > 6) artworkCache.delete(artworkCache.keys().next().value!);
 return image;
}
function drawPhoto(ctx:CanvasRenderingContext2D,photo:HTMLCanvasElement,x:number,y:number,radius:number,accent:string) {
 ctx.save();ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.clip();
 const side=Math.min(photo.width,photo.height);ctx.drawImage(photo,(photo.width-side)/2,(photo.height-side)/2,side,side,x-radius,y-radius,radius*2,radius*2);ctx.restore();
 ctx.beginPath();ctx.arc(x,y,radius+4,0,Math.PI*2);ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.stroke();
}
export interface WeddingRender { canvas: HTMLCanvasElement; overflow: string[] }
export async function renderWedding(draft: WeddingDraft, width: number, height: number, photo?: HTMLCanvasElement,photos:WeddingPhotos={}, studio?:StudioTemplate): Promise<WeddingRender> {
  const template=templateById(draft.templateId);
  const edition = studio ? undefined : template.edition;
  const layers = studio?.layers ?? edition?.layers;
  const usesFont = (style: NonNullable<typeof layers>[number]["style"]) =>
    layers?.some(layer => layer.style === style) || edition?.noPhotoLayers?.some(layer => layer.style === style);
  await loadWeddingFonts(studio ? true : template.premium, template.modern || usesFont("bold") || usesFont("display"));
  if (usesFont("mono")) {
    monoFontLoad ??= new FontFace("WeddingMono", 'url("/vendor/fonts/v1/IBMPlexMono-Regular.woff2")').load()
      .then(font => { document.fonts.add(font); }).catch(error => { monoFontLoad = undefined; throw error; });
    await monoFontLoad;
  }
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = canvas.getContext("2d");
  if (!ctx) { releaseCanvas(canvas); throw new Error("Your browser could not create a drawing canvas."); }
  try {
    if (edition) {
      const scale = Math.min(width / 1000, height / 1400);
      const asset = photos[edition.photo.id];
      ctx.fillStyle = draft.paper;
      ctx.fillRect(0, 0, width, height);
      ctx.translate((width - 1000 * scale) / 2, (height - 1400 * scale) / 2);
      ctx.scale(scale, scale);
      if (template.artwork) ctx.drawImage(await premiumArtwork(template.artwork.src), 0, 0, 1000, 1400);
      if (asset) {
        drawPhotoSlot(ctx, edition.photo, asset, draft.paper, draft.ink);
        if (edition.photo.radius) {
          const { x, y, width, height, radius } = edition.photo;
          ctx.beginPath();
          ctx.roundRect(x, y, width, height, radius);
          ctx.strokeStyle = draft.accent;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
      const rules = !asset && edition.noPhotoRules ? edition.noPhotoRules : edition.rules;
      ctx.strokeStyle = draft.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const rule of rules) {
        ctx.moveTo(rule.x, rule.y);
        ctx.lineTo(rule.x + (rule.vertical ? 0 : rule.length), rule.y + (rule.vertical ? rule.length : 0));
      }
      ctx.stroke();
      const overflow = drawWeddingLayers(ctx, draft, !asset && edition.noPhotoLayers ? edition.noPhotoLayers : edition.layers);
      if (edition.itinerary) overflow.push(...drawItineraryRows(ctx, draft));
      return { canvas, overflow };
    }
    if (studio) {
      const { studioArtwork } = await import("@/core/design-studio/art");
      const scale = Math.min(width / 1000, height / 1400);
      const hasPhoto = studio.photos?.some(slot => photos[slot.id]) ?? false;
      ctx.fillStyle = draft.paper;
      ctx.fillRect(0, 0, width, height);
      ctx.translate((width - 1000 * scale) / 2, (height - 1400 * scale) / 2);
      ctx.scale(scale, scale);
      if (studio.illustration?.placement === "full-bleed") {
        const image = await premiumArtwork(studio.illustration.src);
        ctx.drawImage(image, 0, 0, 1000, 1400);
      } else if (studio.illustration) {
        const image = await premiumArtwork(studio.illustration.src);
        const artWidth = 626 * image.width / image.height;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(86, 532, 828, 626, 2);
        ctx.clip();
        ctx.drawImage(image, (1000 - artWidth) / 2, 532, artWidth, 626);
        ctx.restore();
      }
      ctx.drawImage(await artworkImage(studioArtwork(studio.id, draft, hasPhoto)), 0, 0, 1000, 1400);
      for (const slot of studio.photos ?? []) {
        if (photos[slot.id]) drawPhotoSlot(ctx, slot, photos[slot.id], draft.paper, draft.ink);
      }
      return {canvas,overflow:drawWeddingLayers(ctx,draft,!hasPhoto && studio.fallbackLayers ? studio.fallbackLayers : studio.layers)};
    }
    if(template.modern){
      ctx.drawImage(await artworkImage(modernBackgroundSvg(template.id,draft)),0,0,width,height);
      ctx.scale(width/1000,height/1400);
      const layout=modernLayout(template.id);
      for(const slot of layout.photos)drawPhotoSlot(ctx,slot,photos[slot.id],draft.paper,draft.ink);
      return {canvas,overflow:drawWeddingLayers(ctx,draft,layout.layers)};
    }
    ctx.drawImage(await (template.artwork?premiumArtwork(template.artwork.src):artworkImage(artworkSvg(template, draft))), 0, 0, width, height);
    ctx.scale(width / 1000, height / 1400);
    if(template.premium) {
      const layout=premiumLayout(template.id,!!photo);
      const date=layout.layers.find(layer=>layer.field==="date")!;
      const left=template.id==="champagne-elegance"||template.id==="nachde-nights";
      const x=left?date.x:date.x+date.width/2-75;
      ctx.strokeStyle=draft.accent;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,date.y-15);ctx.lineTo(x+150,date.y-15);ctx.stroke();
      if(template.id==="champagne-elegance"){ctx.beginPath();ctx.moveTo(112,300);ctx.lineTo(112,965);ctx.stroke();}
      if(template.id==="nachde-nights"){ctx.beginPath();ctx.moveTo(64,date.y);ctx.lineTo(64,date.y+105);ctx.stroke();}
      if(photo&&layout.photo)drawPhoto(ctx,photo,layout.photo.x,layout.photo.y,layout.photo.radius,draft.accent);
      const overflow=drawWeddingLayers(ctx,draft,layout.layers);
      return {canvas,overflow};
    }
    const overflow: string[] = [];
    const family = draft.font === "serif" ? '"WeddingSerif", "WeddingHindi"' : '"WeddingHindi"';
    const text = (value: string, label: string, y: number, boxHeight: number, maximum: number, minimum: number, color = draft.ink) => {
      if (!value.trim()) return;
      const measure = (line: string, size: number) => { ctx.font = (draft.font === "serif" ? "500 " : "400 ") + size + "px " + family; return ctx.measureText(line).width; };
      const plan = fitText(value, 700, boxHeight, maximum * draft.textScale, minimum, measure);
      if (!plan.fits) { overflow.push(label); return; }
      ctx.font = (draft.font === "serif" ? "500 " : "400 ") + plan.size + "px " + family;
      ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      const top = y + (boxHeight - plan.lines.length * plan.lineHeight) / 2;
      plan.lines.forEach((line, i) => {
        const bounds = ctx.measureText(line);
        ctx.fillText(line, 500, top + i * plan.lineHeight + textBaseline(bounds,plan.size,plan.lineHeight));
      });
    };
    if(draft.intro)text(draft.intro,"Intro line",255,40,22,18);
    text(draft.heading+(draft.eventSubtitle?"\n"+draft.eventSubtitle:""), "Heading", draft.intro?300:285, draft.intro?80:105, 39, 22);
    if (photo) {
      ctx.save(); ctx.beginPath(); ctx.arc(500, 495, 100, 0, Math.PI * 2); ctx.clip();
      const side = Math.min(photo.width, photo.height);
      ctx.drawImage(photo, (photo.width-side)/2, (photo.height-side)/2, side, side, 400, 395, 200, 200); ctx.restore();
      ctx.beginPath(); ctx.arc(500, 495, 105, 0, Math.PI * 2); ctx.strokeStyle = draft.accent; ctx.lineWidth = 2; ctx.stroke();
    }
    text(draft.name1, "First name", photo ? 622 : 435, photo ? 100 : 150, photo ? 64 : 90, 28);
    text(draft.language === "hi" ? "एवं" : "&", "Separator", photo ? 727 : 590, photo ? 45 : 60, 34, 22, draft.accent);
    text(draft.name2, "Second name", photo ? 777 : 655, photo ? 100 : 150, photo ? 64 : 90, 28);
    const details = photo ? 900 : 840;
    ctx.beginPath(); ctx.moveTo(425,details-15); ctx.lineTo(575,details-15); ctx.strokeStyle=draft.accent; ctx.lineWidth=1.5; ctx.stroke();
    text(formattedDate(draft.date,draft.language), "Date", details, 60, 33, 24);
    text(draft.time, "Time", details+62, 52, 27, 20);
    text(draft.venue, "Venue", details+120, photo&&draft.tagline?85:105, 31, 20);
    text(draft.message, "Message", draft.tagline?(photo?1115:1070):(photo?1140:1090), draft.tagline?(photo?75:110):(photo?100:140), 25, 18);
    if(draft.tagline)text(draft.tagline,"Tagline",photo?1192:1185,photo?35:40,20,18);
    return { canvas, overflow };
  } catch(error) { releaseCanvas(canvas); throw error; }
}
/** File pickers can omit a WebP MIME type. Only bounded, recognised raster headers may fill that gap. */
export async function validateWeddingPhoto(file: File) {
  if (file.type && file.type !== "application/octet-stream" && !["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPG or WebP photo.");
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose a photo smaller than 20 MB.");
  const dimensions = await readImageSize(file);
  if (!dimensions || dimensions.width < 1 || dimensions.height < 1) throw new Error("Choose a PNG, JPG or WebP photo.");
  if (dimensions.width * dimensions.height > 20_000_000) throw new Error("Choose a photo up to 20 megapixels.");
  return dimensions;
}
export async function weddingPhoto(file: File): Promise<HTMLCanvasElement> {
  const dimensions = await validateWeddingPhoto(file);
  const input = !file.type || file.type === "application/octet-stream" ? file.slice(0, file.size, "image/" + dimensions.format) : file;
  const bitmap = await createImageBitmap(input);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.max(1,Math.round(bitmap.width*scale)), height: Math.max(1,Math.round(bitmap.height*scale)) });
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Photo preview is unavailable in this browser.");
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas;
  } finally { bitmap.close(); }
}
export async function exportWedding(draft: WeddingDraft, size: DesignSize, format: "png" | "jpg" | "pdf", photo?: HTMLCanvasElement,photos:WeddingPhotos={}, studio?:StudioTemplate): Promise<Blob> {
  const dimensions = DESIGN_SIZES[size];
  const { canvas, overflow } = await renderWedding(draft, dimensions.width, dimensions.height, photo,photos,studio);
  try {
    if (overflow.length) throw new Error("Shorten the following text before exporting: " + overflow.join(", "));
    const mime = format === "jpg" ? "image/jpeg" : "image/png";
    const blob = await new Promise<Blob>((resolve,reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Image encoding failed. Try a smaller print size.")),mime,.97));
    if (blob.type !== mime) throw new Error("Your browser could not encode the selected format.");
    const actual = await readImageSize(blob);
    if (actual?.width !== dimensions.width || actual.height !== dimensions.height) throw new Error("Export dimensions could not be verified.");
    if (format !== "pdf") return blob;
    // The screenshot PDF engine paginates at screen DPI; a fixed print page needs explicit millimetres.
    // Reuse its underlying local pdf-lib encoder without altering existing screenshot PDF behavior.
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    const pageSize = dimensions.mm.map(mm => mm * 72 / 25.4);
    const image = await pdf.embedPng(await blob.arrayBuffer());
    const page = pdf.addPage([pageSize[0],pageSize[1]]);
    page.drawImage(image,{ x:0,y:0,width:pageSize[0],height:pageSize[1] });
    pdf.setTitle(studio ? draft.heading.replaceAll("\n", " ") || studio.name : "Wedding Studio invitation"); pdf.setCreator(studio ? "Shotexa Design Studio" : "Shotexa Wedding Studio");
    return new Blob([await pdf.save() as Uint8Array<ArrayBuffer>],{ type:"application/pdf" });
  } finally { releaseCanvas(canvas); }
}

