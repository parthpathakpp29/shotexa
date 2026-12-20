import type { WeddingDraft, WeddingTemplate } from "./catalog";

export const PREMIUM_TEMPLATES: WeddingTemplate[] = [
 {id:"rajwada-courtyard",name:"Rajwada Courtyard",occasion:"Wedding",motif:"palace",paper:"#fff0d5",ink:"#70412d",accent:"#ad7939",flower:"#c87868",description:"An illustrated Rajput palace courtyard, scalloped arches, peacocks and a lotus pool.",premium:true,artwork:{src:"/wedding/premium/rajwada-courtyard.webp",width:1060,height:1484}},
 {id:"rangrez",name:"Rangrez",occasion:"Mehndi",motif:"paisley",paper:"#003c2b",ink:"#f7e1ac",accent:"#d2a74f",flower:"#d2a74f",description:"Rich emerald woven texture, intricate gold paisley vines and corner mandalas.",premium:true,artwork:{src:"/wedding/premium/rangrez.webp",width:1060,height:1484}},
 {id:"noor-e-sangeet",name:"Noor-e-Sangeet",occasion:"Sangeet",motif:"stars",paper:"#260929",ink:"#fff0cd",accent:"#e2b95d",flower:"#a52f6a",description:"Glowing lanterns, bougainvillea, sitar and tabla beside a candlelit palace garden.",premium:true,artwork:{src:"/wedding/premium/noor-e-sangeet.webp",width:1060,height:1484}},
 {id:"champagne-elegance",name:"Champagne Elegance",occasion:"Reception",motif:"lotus",paper:"#f4e7cf",ink:"#806030",accent:"#b89553",flower:"#fff5e1",description:"Champagne paper with sculptural ivory blossoms and elegant left-aligned typography.",premium:true,artwork:{src:"/wedding/premium/champagne-elegance.webp",width:1060,height:1484}},
 {id:"nachde-nights",name:"Nachde Nights",occasion:"Sangeet",motif:"stars",paper:"#22091e",ink:"#ffdfaa",accent:"#e5ab66",flower:"#e14f80",description:"Flowing magenta silk, fine golden sunbursts and a festive dhol on deep plum.",premium:true,artwork:{src:"/wedding/premium/nachde-nights.webp",width:1060,height:1484}},
];

export type LayerField = "intro"|"heading"|"eventSubtitle"|"name1"|"name2"|"name1Join"|"couple"|"separator"|"date"|"time"|"venue"|"message"|"tagline"|"day"|"monthYear"|"weekdayTime"|"numericDate"|"year";
export interface WeddingTextLayer {
 field:LayerField; label:string; x:number; y:number; width:number; height:number;
 max:number; min:number; align?:"left"|"center"; style?:"italic"|"sans"|"bold"|"display"|"mono"; accent?:boolean; color?:"paper"|"ink"|"accent"; lineHeight?:number; widthScale?:number; tracking?:number;
}
export interface PremiumLayout { layers:WeddingTextLayer[]; photo?:{x:number;y:number;radius:number} }
const layer=(field:LayerField,label:string,x:number,y:number,width:number,height:number,max:number,min=18,other:Partial<WeddingTextLayer>={}):WeddingTextLayer=>({field,label,x,y,width,height,max,min,...other});

/** All coordinates are design units on a 1000 × 1400 page. No text is present in artwork. */
function basePremiumLayout(id:string,withPhoto:boolean):PremiumLayout {
 if(id==="rajwada-courtyard") return {photo:withPhoto?{x:500,y:590,radius:66}:undefined,layers:[
  layer("intro","Intro line",220,405,560,55,22),
  layer("heading","Event title",220,470,560,withPhoto?45:62,35,24),
  layer("name1","First name",210,withPhoto?680:550,580,withPhoto?82:120,withPhoto?64:94,28),
  layer("separator","Separator",220,withPhoto?765:677,560,40,28,18,{accent:true}),
  layer("name2","Second name",210,withPhoto?810:722,580,withPhoto?82:120,withPhoto?64:94,28),
  layer("date","Date",220,905,560,50,31,22),layer("time","Time",220,960,560,42,24),
  layer("venue","Venue",240,1020,520,80,28,20),layer("message","Message",235,1110,530,75,22),
  layer("tagline","Tagline",245,1195,510,40,20),
 ]};
 if(id==="rangrez") return {photo:withPhoto?{x:620,y:590,radius:70}:undefined,layers:[
  layer("intro","Intro line",325,230,590,85,24),
  layer("heading","Event title",325,340,590,170,115,36,{style:"italic"}),
  layer("couple","Couple names",325,withPhoto?690:580,590,125,70,28,{style:"italic"}),
  layer("date","Date",325,withPhoto?835:790,590,55,32,22),
  layer("time","Time",325,withPhoto?895:850,590,45,29,20),
  layer("venue","Venue",325,withPhoto?960:930,590,100,27,20),
  layer("message","Message",325,withPhoto?1075:1055,570,70,22),
  layer("tagline","Tagline",335,withPhoto?1155:1140,540,45,22,18,{accent:true}),
 ]};
 if(id==="noor-e-sangeet") return {photo:withPhoto?{x:510,y:550,radius:60}:undefined,layers:[
  layer("intro","Intro line",220,300,580,65,25),
  layer("heading","Event title",215,390,590,withPhoto?90:160,withPhoto?86:118,36,{style:"italic"}),
  layer("couple","Couple names",215,withPhoto?630:580,590,withPhoto?95:100,66,28,{style:"italic",accent:true}),
  layer("date","Date",220,withPhoto?745:715,580,withPhoto?45:50,32,22),
  layer("time","Time",220,withPhoto?800:775,580,40,30,20),
  layer("venue","Venue",220,withPhoto?850:830,580,65,27,20,{accent:true}),
  layer("message","Message",240,withPhoto?920:905,540,55,21),
  layer("tagline","Tagline",260,withPhoto?980:970,500,30,18),
 ]};
 if(id==="champagne-elegance") return {photo:withPhoto?{x:780,y:350,radius:68}:undefined,layers:[
  layer("intro","Intro line",155,220,withPhoto?500:570,50,25,18,{align:"left"}),
  layer("name1Join","First name",155,300,withPhoto?500:610,130,100,28,{align:"left"}),
  layer("name2","Second name",155,435,withPhoto?500:610,130,100,28,{align:"left"}),
  layer("heading","Event title",155,580,570,60,28,22,{align:"left"}),
  layer("date","Date",155,660,550,50,29,20,{align:"left"}),
  layer("time","Time",155,715,500,45,28,20,{align:"left"}),
  layer("venue","Venue",155,780,500,70,27,20,{align:"left"}),
  layer("message","Message",155,860,370,70,21,18,{align:"left"}),
  layer("tagline","Tagline",155,940,290,45,20,18,{align:"left",style:"italic"}),
 ]};
 if(id==="nachde-nights") return {photo:withPhoto?{x:780,y:765,radius:63}:undefined,layers:[
  layer("intro","Intro line",65,215,600,60,25,18,{align:"left",style:"sans"}),
  layer("heading","Event title",65,295,610,220,145,36,{align:"left",style:"sans"}),
  layer("eventSubtitle","Event subtitle",65,520,610,165,115,28,{align:"left",style:"italic",accent:true}),
  layer("couple","Couple names",65,700,610,125,73,28,{align:"left",style:"italic"}),
  layer("date","Date",90,865,570,50,30,22,{align:"left",style:"sans"}),
  layer("time","Time",90,925,570,45,28,20,{align:"left",style:"sans"}),
  layer("venue","Venue",65,995,600,80,26,20,{align:"left",style:"sans"}),
  layer("message","Message",65,1075,390,60,21,18,{align:"left"}),
  layer("tagline","Tagline",65,1140,280,35,19,18,{align:"left"}),
 ]};
 throw new Error("Unknown premium template: "+id);
}

/** Compact display leading increases hierarchy without moving any safe content box. */
export function premiumLayout(id:string,withPhoto:boolean):PremiumLayout {
 const layout=basePremiumLayout(id,withPhoto);
 return {...layout,layers:layout.layers.map(layer=>{
  const display=["heading","name1","name2","name1Join","couple","eventSubtitle"].includes(layer.field);
  return {...layer,lineHeight:display?1.1:1.25,style:display?layer.style:(layer.style??"sans"),max:display?Math.round(layer.max*1.12):Math.max(layer.max,25),min:display?layer.min:Math.min(22,layer.height/1.25)};
 })};
}
export function premiumWording(id:string,language:"en"|"hi"):Pick<WeddingDraft,"intro"|"heading"|"eventSubtitle"|"tagline"|"message"|"date"|"time"> | undefined {
 const hi=language==="hi";
 switch(id) {
  case "rajwada-courtyard": return {intro:hi?"स्नेहपूर्ण आमंत्रण":"TOGETHER WITH OUR FAMILIES",heading:hi?"शुभ विवाह":"Wedding celebration",eventSubtitle:"",tagline:hi?"प्रेम के नए सफ़र का आरंभ":"A beautiful beginning",message:hi?"सपरिवार पधारकर नवयुगल को आशीर्वाद दें।":"Bless us with your presence on our wedding day.",date:"2027-02-18",time:hi?"शाम ६ बजे":"6:00 PM"};
  case "rangrez": return {intro:hi?"मेहंदी, खुशियाँ और उत्सव":"HENNA, HAPPINESS & CELEBRATION",heading:hi?"मेहंदी":"Mehndi",eventSubtitle:"",tagline:hi?"रंगों और रिश्तों की एक शाम":"An evening coloured with love",message:hi?"मेहंदी, हँसी और अपनों के संग एक शाम।":"Join us for henna, laughter and a little magic.",date:"2027-02-16",time:hi?"शाम ४ बजे":"4:00 PM"};
  case "noor-e-sangeet": return {intro:hi?"सुरों और नृत्य की एक शाम":"AN EVENING OF MUSIC & DANCE",heading:hi?"संगीत":"Sangeet",eventSubtitle:"",tagline:hi?"मिलकर खुशियाँ मनाएँ":"Let the celebrations begin",message:hi?"सुरों और नृत्य संग खुशियाँ मनाएँ।":"An evening of melodies, dancing and celebration.",date:"2027-02-17",time:hi?"शाम ७ बजे":"7:00 PM"};
  case "champagne-elegance": return {intro:hi?"हमारे साथ जश्न मनाएँ":"CELEBRATE WITH US",heading:hi?"विवाह स्वागत समारोह":"WEDDING RECEPTION",eventSubtitle:"",tagline:hi?"हमेशा के लिए साथ":"A toast to forever",message:hi?"हमारे साथ इस नए सफ़र का उत्सव मनाएँ।":"Join us for dinner and a toast to forever.",date:"2027-02-19",time:hi?"शाम ७ बजे":"7:00 PM"};
  case "nachde-nights": return {intro:hi?"संगीत • नृत्य • उत्सव":"MUSIC • DANCE • CELEBRATION",heading:hi?"संगीत":"SANGEET",eventSubtitle:hi?"की रात":"NIGHT",tagline:hi?"खुशियों पर थिरकें":"Dance into forever",message:hi?"संगीत की धुन पर अपनों संग थिरकें।":"Bring your best moves. Let us celebrate!",date:"2027-02-17",time:hi?"शाम ७ बजे":"7:00 PM"};
 }
}

