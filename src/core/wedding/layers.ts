import { formattedDate, type WeddingDraft } from "./catalog";
import type { LayerField, WeddingTextLayer } from "./premium";
import { fitText, textBaseline, type TextPlan } from "./text";
export type WeddingTypeface="serif"|"italic"|"sans"|"hindi"|"bold"|"display"|"mono";
export function layerValue(draft:WeddingDraft,field:LayerField):string {
 const join=draft.language==="hi"?"एवं":"&";
 switch(field) {
  case "date":return formattedDate(draft.date,draft.language);
  case "numericDate":return formattedDate(draft.date,draft.language)?draft.date.split("-").reverse().join("."):"";
  case "day":return formattedDate(draft.date,draft.language)?String(Number(draft.date.slice(8))):"";
  case "monthYear":return formattedDate(draft.date,draft.language)?new Intl.DateTimeFormat(draft.language==="hi"?"hi-IN":"en-IN",{month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(draft.date+"T12:00:00Z")).toLocaleUpperCase():"";
  case "weekdayTime":return [formattedDate(draft.date,draft.language)?new Intl.DateTimeFormat(draft.language==="hi"?"hi-IN":"en-IN",{weekday:"long",timeZone:"UTC"}).format(new Date(draft.date+"T12:00:00Z")):"",draft.time].filter(Boolean).join(" · ");
  case "separator":return draft.name1&&draft.name2?join:"";
  case "name1Join":return draft.name1+(draft.name1&&draft.name2?" "+join:"");
  case "couple":return [draft.name1,draft.name2].filter(Boolean).join(" "+join+" ");
  case "heading":return draft.heading+(!["nachde-nights","haldi-party","colourful-mehndi"].includes(draft.templateId)&&draft.eventSubtitle?"\n"+draft.eventSubtitle:"");
  default:return draft[field] ?? "";
 }
}
export function layerTypeface(draft:WeddingDraft,value:string,style?:WeddingTextLayer["style"]):WeddingTypeface {
 if(draft.font==="sans" || /[\u0900-\u097f]/.test(value))return "hindi";
 return style==="italic"?"italic":style==="sans"?"sans":style==="bold"?"bold":style==="display"?"display":style==="mono"?"mono":"serif";
}
export function layerFont(typeface:WeddingTypeface,size:number):string {
 switch(typeface) {
  case "serif":return '500 '+size+'px "WeddingSerif", "WeddingHindi"';
  case "italic":return 'italic 400 '+size+'px "WeddingItalic", "WeddingHindi"';
  case "sans":return '400 '+size+'px "WeddingSans", "WeddingHindi"';
  case "display":return '400 '+size+'px "WeddingDisplay", "WeddingHindi"';
  case "mono":return '400 '+size+'px "WeddingMono", "WeddingHindi"';
  case "bold":return '600 '+size+'px "WeddingBold", "WeddingHindi"';
  case "hindi":return '400 '+size+'px "WeddingHindi"';
 }
}
export interface ResolvedWeddingLayer { layer:WeddingTextLayer; value:string; typeface:WeddingTypeface; plan:TextPlan }
export function resolveWeddingLayers(draft:WeddingDraft,layers:WeddingTextLayer[],measure:(text:string,size:number,typeface:WeddingTypeface,tracking:number)=>number):ResolvedWeddingLayer[] {
 return layers.map(layer=>{
  const value=layerValue(draft,layer.field),typeface=layerTypeface(draft,value,layer.style);
  return {layer,value,typeface,plan:fitText(value,layer.width,layer.height,layer.max*draft.textScale,layer.min,(text,size)=>measure(text,size,typeface,typeface==="hindi"?0:layer.tracking??0)*(layer.widthScale??1),typeface==="hindi"?Math.max(1.3,layer.lineHeight??1.5):(layer.lineHeight??1.5))};
 });
}
export function drawWeddingLayers(ctx:CanvasRenderingContext2D,draft:WeddingDraft,layers:WeddingTextLayer[]):string[] {
 const resolved=resolveWeddingLayers(draft,layers,(text,size,typeface,tracking)=>{
  ctx.font=layerFont(typeface,size);
  if ("letterSpacing" in ctx) ctx.letterSpacing=tracking+"px";
  return ctx.measureText(text).width;
 });
 const overflow:string[]=[];
 for(const {layer,value,typeface,plan} of resolved) {
  if(!value.trim())continue;
  if(!plan.fits){overflow.push(layer.label);continue;}
  ctx.font=layerFont(typeface,plan.size);ctx.fillStyle=layer.color?draft[layer.color]:layer.accent?draft.accent:draft.ink;
  ctx.textAlign=layer.align??"center";ctx.textBaseline="alphabetic";
  const x=layer.align==="left"?layer.x:layer.x+layer.width/2;
  const top=layer.y+(layer.height-plan.lines.length*plan.lineHeight)/2;
  ctx.save();ctx.translate(x,0);ctx.scale(layer.widthScale??1,1);
  if ("letterSpacing" in ctx) ctx.letterSpacing=(typeface==="hindi"?0:layer.tracking??0)+"px";
  plan.lines.forEach((line,i)=>{
   const offset=textBaseline(ctx.measureText(line),plan.size,plan.lineHeight);
   ctx.fillText(line,0,top+i*plan.lineHeight+offset);
  });ctx.restore();
 }
 return overflow;
}

