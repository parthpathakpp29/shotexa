import type { PhotoCrop } from "./photos";
import { MORE_MODERN_TEMPLATES, moreModernLayout, moreModernWording, moreModernBackground } from "./modern-additions";
import type { WeddingDraft,WeddingTemplate } from "./catalog";
import type { WeddingTextLayer } from "./premium";
export interface PhotoSlot { id:string; label:string; x:number;y:number;width:number;height:number;radius:number; angle?:number;frame?:number;bottomFrame?:number;monochrome?:boolean;demo?:string;demoCrop?:PhotoCrop;fit?:"contain";role?:"logo" }
export interface ModernLayout { layers:WeddingTextLayer[]; photos:PhotoSlot[] }
export const MODERN_TEMPLATES:WeddingTemplate[]=[
 {id:"haldi-party",name:"Haldi Party",occasion:"Haldi",motif:"marigold",paper:"#fff0c3",ink:"#b83205",accent:"#f69d12",flower:"#ffcf37",premium:true,modern:true,description:"Oversized orange Haldi lettering, sunny checkerboard borders and a large adjustable photo."},
 {id:"bw-editorial-wedding",name:"Black & White Editorial Wedding",occasion:"Wedding",motif:"arch",paper:"#f6f2e7",ink:"#171717",accent:"#d9d3c4",flower:"#ffffff",premium:true,modern:true,description:"Rounded monochrome editorial panels, two independent photographs and a statement date."},
 {id:"polaroid-save-the-date",name:"Polaroid Save the Date",occasion:"Save the Date",motif:"botanical",paper:"#f4ead6",ink:"#70371e",accent:"#b58353",flower:"#b18270",premium:true,modern:true,description:"Two overlapping angled Polaroid frames, original botanical details and expressive date typography."},
 ...MORE_MODERN_TEMPLATES,
];
const l=(field:WeddingTextLayer["field"],label:string,x:number,y:number,width:number,height:number,max:number,style?:WeddingTextLayer["style"],extra:Partial<WeddingTextLayer>={}):WeddingTextLayer=>({field,label,x,y,width,height,max,min:20,style,lineHeight:1.15,...extra});
export function modernLayout(id:string):ModernLayout {
 switch(id){
 case "haldi-party":return {photos:[{id:"primary",label:"Main photo",x:6,y:438,width:988,height:690,radius:4,demo:"/wedding/demos/haldi.webp"}],layers:[
  l("heading","Event title",155,5,690,205,218,"display",{min:44,lineHeight:1,widthScale:1.35}),
  l("eventSubtitle","Event subtitle",155,215,690,205,218,"display",{min:44,lineHeight:1,widthScale:1.35}),
  l("intro","Intro line",30,1145,440,35,23,"bold",{align:"left"}),
  l("tagline","Tagline",30,1185,440,112,57,"display",{align:"left",lineHeight:1}),
  l("message","Message",30,1305,440,55,24,"sans",{align:"left"}),
  l("couple","Couple names",540,1150,430,78,49,"bold",{align:"left",min:26}),
  l("date","Date",540,1235,265,42,28,"bold",{align:"left"}),
  l("time","Time",815,1235,155,42,28,"bold",{align:"left"}),
  l("venue","Venue",540,1288,430,65,28,"bold",{align:"left"}),
 ]};
 case "bw-editorial-wedding":return {photos:[
  {id:"primary",label:"Portrait photo",x:12,y:280,width:560,height:810,radius:24,monochrome:true,demo:"/wedding/demos/wedding.webp"},
  {id:"detail",label:"Detail photo",x:584,y:280,width:404,height:420,radius:24,monochrome:true,demo:"/wedding/demos/detail.webp"},
 ],layers:[
  l("intro","Intro line",55,35,890,45,25,"sans",{color:"paper"}),
  l("couple","Couple names",40,95,920,120,112,undefined,{min:28,color:"paper",lineHeight:1.05}),
  l("heading","Event title",55,225,890,30,23,"sans",{color:"paper"}),
  l("day","Day",610,725,350,210,208,undefined,{min:60,lineHeight:1}),
  l("monthYear","Month and year",610,955,350,95,48,undefined,{min:25}),
  l("weekdayTime","Day and time",45,1120,910,50,33,"sans",{color:"paper"}),
  l("venue","Venue",50,1190,900,72,34,undefined,{min:22,color:"paper"}),
  l("message","Message",55,1275,890,43,25,"sans",{color:"paper"}),
  l("tagline","Tagline",55,1330,890,37,24,"italic",{color:"paper"}),
 ]};
 case "polaroid-save-the-date":return {photos:[
  {id:"primary",label:"Couple photo",x:95,y:255,width:535,height:615,radius:0,angle:-5,frame:14,bottomFrame:48,demo:"/wedding/demos/wedding.webp"},
  {id:"detail",label:"Memory photo",x:600,y:465,width:315,height:385,radius:0,angle:9,frame:12,bottomFrame:37,demo:"/wedding/demos/detail.webp"},
 ],layers:[
  l("intro","Intro line",100,42,800,38,25,"sans"),
  l("heading","Event title",60,95,880,128,100,"italic",{min:32}),
  l("numericDate","Date",65,940,870,135,112,undefined,{min:35,lineHeight:1.05}),
  l("couple","Couple names",80,1090,840,90,72,undefined,{min:28}),
  l("venue","Venue",120,1190,760,65,30,"sans"),
  l("time","Time",180,1260,640,35,24,"sans"),
  l("message","Message",135,1300,730,40,25,"sans"),
  l("tagline","Tagline",165,1350,670,30,23,"italic"),
 ]};
 default:return moreModernLayout(id);
 }
}
export function modernWording(id:string,language:"en"|"hi"):Partial<WeddingDraft>|undefined {
 const hi=language==="hi";
 if(id==="haldi-party")return {intro:"",heading:hi?"हल्दी":"HALDI",eventSubtitle:hi?"समारोह":"PARTY",tagline:hi?"हल्दी के रंग\nअपनों के संग":"GOOD VIBES &\nGOLDEN HUES",message:hi?"पीले परिधान में पधारें":"Wear a little sunshine",date:"2027-02-22",time:hi?"सुबह १० बजे":"10 AM",venue:hi?"द पाम हाउस, उदयपुर":"THE PALM HOUSE, UDAIPUR"};
 if(id==="bw-editorial-wedding")return {intro:hi?"परिवार के स्नेह और आशीर्वाद के साथ":"TOGETHER WITH OUR FAMILIES",heading:hi?"हमारा शुभ विवाह":"OUR WEDDING",eventSubtitle:"",message:hi?"सपरिवार पधारकर आशीर्वाद दें":"Join us as we begin forever",tagline:"",date:"2027-02-28",time:hi?"शाम ६ बजे":"6 PM",venue:hi?"द इम्पीरियल गार्डन, दिल्ली":"THE IMPERIAL GARDEN, DELHI"};
 if(id==="polaroid-save-the-date")return {intro:"",heading:hi?"शुभ दिन याद रखें":"Save the Date",eventSubtitle:"",date:"2027-01-23",time:"",venue:hi?"लखनऊ, भारत":"LUCKNOW, INDIA",message:hi?"औपचारिक निमंत्रण शीघ्र भेजेंगे":"INVITATION TO FOLLOW",tagline:""};
 return moreModernWording(id,language);
}
const star=(cx:number,cy:number,r:number)=>Array.from({length:20},(_,i)=>{const a=i*Math.PI/10,rr=i%2?r*.48:r;return (cx+Math.cos(a)*rr)+","+(cy+Math.sin(a)*rr)}).join(" ");
export function modernBackgroundSvg(id:string,colors:{paper:string;ink:string;accent:string}):string {
 const extra=moreModernBackground(id,colors);if(extra)return extra;
 const {paper,ink,accent}=colors;
 let art="";
 if(id==="haldi-party"){
  for(let row=0;row<6;row++)for(let col=0;col<2;col++)for(const x of [col*70,860+col*70])art+='<rect x="'+x+'" y="'+row*72+'" width="70" height="72" fill="'+((row+col)%2?accent:"#ef6509")+'"/>';
  art+='<polygon points="'+star(72,355,48)+'" fill="'+paper+'"/><polygon points="'+star(930,68,42)+'" fill="'+paper+'"/><path d="M508 1152V1354" stroke="'+ink+'" stroke-width="2"/>';
  for(let i=0;i<16;i++)art+='<rect x="'+i*64+'" y="1375" width="64" height="25" fill="'+(i%2?accent:"#ef6509")+'"/>';
 }else if(id==="bw-editorial-wedding"){
  art='<rect x="12" y="12" width="976" height="255" rx="24" fill="'+ink+'"/><rect x="584" y="712" width="404" height="378" rx="24" fill="'+accent+'"/><rect x="12" y="1102" width="976" height="286" rx="24" fill="'+ink+'"/><path d="M280 1180H720" stroke="'+paper+'" stroke-width="1"/>';
 }else{
  art='<defs><pattern id="grain" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r=".6" fill="'+accent+'" opacity=".12"/><circle cx="7" cy="8" r=".4" fill="'+ink+'" opacity=".08"/></pattern></defs><rect width="1000" height="1400" fill="url(#grain)"/>';
  const twig='<path d="M0 0Q55-100 18-200M26-72q-60-22-48-50q44 2 48 50M28-115q56-30 54-62q-43 2-54 62M24-165q-38-22-29-47q31 4 29 47" fill="none" stroke="'+accent+'" stroke-width="2"/>';
  art+='<g transform="translate(48 1050) rotate(-25)">'+twig+'</g><g transform="translate(960 370) rotate(145)">'+twig+'</g><path d="M430 1280H570" stroke="'+accent+'" stroke-width="1.5"/>';
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400" viewBox="0 0 1000 1400"><rect width="1000" height="1400" fill="'+paper+'"/>'+art+'</svg>';
}

