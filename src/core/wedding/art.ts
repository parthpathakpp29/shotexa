import { modernBackgroundSvg,modernLayout } from "./modern";
import { starterDraft, type WeddingTemplate } from "./catalog";
import { premiumLayout } from "./premium";
import { resolveWeddingLayers } from "./layers";

const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const flower = (x: number, y: number, r: number, color: string, gold: string) =>
  '<g transform="translate(' + x + ' ' + y + ')">' +
  repeat(8, i => '<ellipse rx="' + r * .33 + '" ry="' + r * .7 + '" cy="' + -r * .48 + '" fill="' + color + '" transform="rotate(' + i * 45 + ')" opacity=".86"/>') +
  '<circle r="' + r * .22 + '" fill="' + gold + '"/></g>';
const lotus = (x: number, y: number, scale: number, t: WeddingTemplate) =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')" stroke="' + t.accent + '" stroke-width="1.5">' +
  [-55, -28, 0, 28, 55].map(angle => '<path d="M0 0 Q-42 -50 0 -110 Q42 -50 0 0Z" fill="' + t.flower + '" fill-opacity=".55" transform="rotate(' + angle + ')"/>').join("") +
  '<path d="M-100 8 Q0 45 100 8 M-70 23 Q0 48 70 23" fill="none"/></g>';
const leaves = (x: number, y: number, flip: number, t: WeddingTemplate) =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + flip + ' 1)" stroke="' + t.accent + '" fill="' + t.accent + '">' +
  '<path d="M0 0 Q120 -90 90 -250" fill="none" stroke-width="3"/>' +
  repeat(9, i => '<ellipse cx="' + (12 + i * 11 - i * i * .5) + '" cy="' + (-20 - i * 25) + '" rx="10" ry="30" transform="rotate(' + (i % 2 ? 45 : -35) + ' ' + (12 + i * 11 - i * i * .5) + ' ' + (-20 - i * 25) + ')" opacity=".55"/>') +
  '</g>';

export function artworkSvg(template: WeddingTemplate, colors?: { paper: string; ink: string; accent: string }): string {
  const t = { ...template, ...colors };
  if(t.artwork)return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400" viewBox="0 0 1000 1400"><image href="'+t.artwork.src+'" width="1000" height="1400" preserveAspectRatio="none"/></svg>';
  let art = "";
  if (t.motif === "palace") {
    art = '<path d="M85 1150V280Q85 220 145 220V165Q175 115 205 165V220H265V180Q315 125 365 180V220H420V170Q500 40 580 170V220H635V180Q685 125 735 180V220H795V165Q825 115 855 165V220Q915 220 915 280V1150" fill="none" stroke="' + t.accent + '" stroke-width="3"/>' +
    '<path d="M120 1180V330Q120 285 160 285H840Q880 285 880 330V1180" fill="none" stroke="' + t.accent + '" opacity=".45" stroke-width="2"/>' +
    repeat(5, i => '<path d="M' + (230 + i * 135) + ' 220v-30q22-40 44 0v30" fill="' + t.accent + '" opacity=".25"/>') +
    lotus(500, 1300, .65, t) + flower(92, 1210, 42, t.flower, t.accent) + flower(908, 1210, 42, t.flower, t.accent);
  } else if (t.motif === "marigold") {
    art = repeat(9, i => {
      const x = 100 + i * 100, y = 90 + Math.sin(i * Math.PI / 8) * 140;
      return '<path d="M' + x + ' 30V' + y + '" stroke="' + t.accent + '" stroke-width="2"/>' +
        repeat(4, j => flower(x, y - j * 22, 21, t.flower, t.accent)) +
        '<path d="M' + (x - 13) + ' ' + (y + 23) + 'q13 32 26 0" fill="' + t.accent + '"/>';
    }) + leaves(55, 1360, 1, t) + leaves(945, 1360, -1, t) +
    repeat(7, i => flower(125 + i * 125, 1300 + (i % 2) * 25, 30, t.flower, t.accent));
  } else if (t.motif === "botanical") {
    art = leaves(40, 360, 1, t) + leaves(960, 360, -1, t) + leaves(40, 1350, 1, t) + leaves(960, 1350, -1, t) +
      [[90,180],[175,115],[910,180],[825,115],[95,1255],[905,1255]].map(([x,y]) => flower(x,y,30,t.flower,t.accent)).join("") +
      '<ellipse cx="500" cy="215" rx="64" ry="44" fill="none" stroke="' + t.accent + '" stroke-width="1.5"/>' +
      '<path d="M480 210q20-35 40 0q-20 35-40 0" fill="none" stroke="' + t.accent + '"/>';
  } else if (t.motif === "lotus") {
    art = lotus(500, 220, .95, t) + lotus(170, 1310, .7, t) + lotus(830, 1310, .7, t) +
      '<path d="M85 1200Q20 700 85 280 M915 1200Q980 700 915 280" fill="none" stroke="' + t.accent + '" stroke-width="2"/>' +
      repeat(18, i => '<circle cx="' + (i % 2 ? 81 : 919) + '" cy="' + (330 + Math.floor(i / 2) * 95) + '" r="3" fill="' + t.accent + '"/>');
  } else if (t.motif === "stars") {
    art = '<circle cx="500" cy="190" r="55" fill="none" stroke="' + t.accent + '" stroke-width="2"/>' +
      repeat(32, i => '<path d="M500 115v-18" stroke="' + t.accent + '" transform="rotate(' + i * 11.25 + ' 500 190)"/>') +
      repeat(40, i => { const x = 85 + ((i * 193) % 830), y = 85 + ((i * 137) % 1230); return (x < 135 || x > 865 || y < 260 || y > 1210) ? '<path d="M' + (x-6) + ' ' + y + 'h12m-6-6v12" stroke="' + t.accent + '" opacity=".7"/>' : ""; }) +
      '<path d="M140 1250Q500 1380 860 1250 M190 1275Q500 1400 810 1275" fill="none" stroke="' + t.accent + '" opacity=".6"/>';
  } else if (t.motif === "paisley") {
    const paisley = '<path d="M0 0C-80-60-45-170 15-150C100-120 30-45 65-25C125 20 30 80 0 0Z" fill="none" stroke="' + t.accent + '" stroke-width="3"/><path d="M0-20C-45-60-25-120 10-110C55-90 0-45 30-20C60 20 10 25 0-20Z" fill="' + t.accent + '" opacity=".22"/>';
    art = [[155,235,0],[845,235,0],[155,1270,180],[845,1270,180]].map(([x,y,r]) => '<g transform="translate('+x+' '+y+') rotate('+r+')">'+paisley+'</g>').join("") +
      '<rect x="78" y="78" width="844" height="1244" rx="180" fill="none" stroke="' + t.accent + '" stroke-dasharray="1 12" stroke-linecap="round" stroke-width="4"/>' + lotus(500,200,.6,t);
  } else {
    art = '<path d="M110 1240V480C110 80 890 80 890 480V1240 M130 1240V480C130 110 870 110 870 480V1240" fill="none" stroke="' + t.accent + '" stroke-width="2"/>' +
      flower(150,1210,46,t.flower,t.accent) + flower(850,1210,46,t.flower,t.accent) +
      leaves(65,1340,1,t) + leaves(935,1340,-1,t);
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400" viewBox="0 0 1000 1400"><rect width="1000" height="1400" fill="' + t.paper + '"/><rect x="38" y="38" width="924" height="1324" rx="2" stroke="' + t.accent + '" fill="none" stroke-width="2"/><rect x="48" y="48" width="904" height="1304" stroke="' + t.accent + '" fill="none" opacity=".4"/>' + art + '</svg>';
}

/** Public, crawlable original examples. The editor uses the same ornament artwork. */
export function templatePreviewSvg(t: WeddingTemplate, artworkData?:string,fontData:Record<string,string>={}): string {
  if(t.premium&&(t.artwork||t.modern)){
    const draft=starterDraft(t.occasion,"en",t.id),layout=t.modern?modernLayout(t.id):premiumLayout(t.id,false);
    const resolved=resolveWeddingLayers(draft,layout.layers,(value,size,typeface)=>value.length*size*(typeface==="display"?.43:.5));
    const escape=(value:string)=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    let background=t.modern?modernBackgroundSvg(t.id,draft):artworkSvg(t).replace(t.artwork!.src,artworkData??t.artwork!.src);
    const fonts=Object.entries(fontData).map(([family,data])=>'@font-face{font-family:'+family+';src:url('+data+')}').join("");
    let text='<defs><style>'+fonts+'</style></defs>';
    if(t.modern)for(const slot of modernLayout(t.id).photos){
      const frame=slot.frame??0,bottom=slot.bottomFrame??frame;
      text+='<g transform="translate('+(slot.x+slot.width/2)+' '+(slot.y+slot.height/2)+') rotate('+(slot.angle??0)+')">';
      if(frame)text+='<rect x="'+(-slot.width/2-frame)+'" y="'+(-slot.height/2-frame)+'" width="'+(slot.width+frame*2)+'" height="'+(slot.height+frame+bottom)+'" fill="#fffdf6"/>';
      text+='<rect x="'+(-slot.width/2)+'" y="'+(-slot.height/2)+'" width="'+slot.width+'" height="'+slot.height+'" rx="'+slot.radius+'" fill="'+draft.accent+'" opacity=".24"/><text text-anchor="middle" y="10" font-family="Arial" font-size="24" fill="'+draft.ink+'">'+slot.label+'</text></g>';
    }
    text+=resolved.map(({layer,value,typeface,plan})=>{
      if(!value||!plan.fits)return "";
      const left=layer.align==="left",x=left?layer.x:layer.x+layer.width/2,sx=layer.widthScale??1;
      const top=layer.y+(layer.height-plan.lines.length*plan.lineHeight)/2;
      const family=typeface==="display"?"PreviewDisplay":typeface==="sans"||typeface==="bold"?"PreviewSans":"Georgia,serif";
      return plan.lines.map((line,i)=>'<text transform="scale('+sx+' 1)" x="'+x/sx+'" y="'+(top+i*plan.lineHeight+plan.lineHeight/2+plan.size*(typeface==="display"?.43:.32))+'" fill="'+(layer.color?draft[layer.color]:layer.accent?draft.accent:draft.ink)+'" text-anchor="'+(left?"start":"middle")+'" font-family="'+family+'" font-size="'+plan.size+'" font-style="'+(typeface==="italic"?"italic":"normal")+'">'+escape(line)+'</text>').join("");
    }).join("");
    background=background.replace("</svg>",text+"</svg>");
    return background;
  }

  const heading = t.occasion === "Welcome Board" ? "WELCOME TO OUR WEDDING" : t.occasion.toUpperCase();
  const text = '<g fill="' + t.ink + '" text-anchor="middle" font-family="Georgia,serif">' +
    '<text x="500" y="365" font-size="25" letter-spacing="4">' + heading + '</text>' +
    '<text x="500" y="555" font-size="88">Aarya</text><text x="500" y="635" font-size="42" font-style="italic">&amp;</text><text x="500" y="735" font-size="88">Vivaan</text>' +
    '<path d="M420 810H580" stroke="' + t.accent + '"/><text x="500" y="880" font-size="30">14 February 2027</text><text x="500" y="940" font-size="25">6:00 pm onwards</text><text x="500" y="1020" font-size="29">Gulmohar Bagh, Jaipur</text>' +
    '<text x="500" y="1130" font-size="23">A celebration of love, family and new beginnings.</text></g>';
  return artworkSvg(t).replace("</svg>", text + "</svg>");
}

