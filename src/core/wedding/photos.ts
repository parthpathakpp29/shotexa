import type { PhotoSlot } from "./modern";
export interface PhotoCrop { zoom:number;x:number;y:number }
export interface WeddingPhotoAsset { canvas:HTMLCanvasElement; crop:PhotoCrop; name:string }
export type WeddingPhotos=Record<string,WeddingPhotoAsset>;
export const DEFAULT_PHOTO_CROP:PhotoCrop={zoom:1,x:50,y:50};
export function cropGeometry(sourceWidth:number,sourceHeight:number,targetWidth:number,targetHeight:number,crop:PhotoCrop){
 const ratio=targetWidth/targetHeight,zoom=Math.max(1,Math.min(3,Number.isFinite(crop.zoom)?crop.zoom:1));
 const width=Math.min(sourceWidth,sourceHeight*ratio)/zoom,height=width/ratio;
 const clamp=(v:number)=>Math.max(0,Math.min(100,Number.isFinite(v)?v:50))/100;
 return {x:Math.max(0,sourceWidth-width)*clamp(crop.x),y:Math.max(0,sourceHeight-height)*clamp(crop.y),width,height};
}
export function drawPhotoSlot(ctx:CanvasRenderingContext2D,slot:PhotoSlot,asset:WeddingPhotoAsset|undefined,paper:string,ink:string) {
 ctx.save();
 ctx.translate(slot.x+slot.width/2,slot.y+slot.height/2);
 ctx.rotate((slot.angle??0)*Math.PI/180);
 const x=-slot.width/2,y=-slot.height/2,frame=slot.frame??0,bottom=slot.bottomFrame??frame;
 if(frame){
  ctx.save();ctx.shadowColor="#281c1438";ctx.shadowBlur=15;ctx.shadowOffsetY=6;ctx.fillStyle="#fffdf6";
  ctx.fillRect(x-frame,y-frame,slot.width+frame*2,slot.height+frame+bottom);ctx.restore();
 }
 ctx.beginPath();ctx.roundRect(x,y,slot.width,slot.height,slot.radius);ctx.clip();
 if(asset){
  if (slot.fit === "contain") {
   const ratio = Math.min(slot.width / asset.canvas.width, slot.height / asset.canvas.height);
   const width = asset.canvas.width * ratio, height = asset.canvas.height * ratio;
   ctx.drawImage(asset.canvas, x, y + (slot.height - height) / 2, width, height);
   ctx.restore();
   return;
  }
  const crop=cropGeometry(asset.canvas.width,asset.canvas.height,slot.width,slot.height,asset.crop);
  // Explicit luminance conversion avoids relying on Canvas filter support in Safari/WebKit.
  if(slot.monochrome){
   const temp=Object.assign(document.createElement("canvas"),{width:asset.canvas.width,height:asset.canvas.height});
   try{
    const local=temp.getContext("2d",{willReadFrequently:true});if(!local)throw new Error("Monochrome photo rendering is unavailable.");
    local.drawImage(asset.canvas,0,0);const image=local.getImageData(0,0,temp.width,temp.height);
    for(let i=0;i<image.data.length;i+=4){const grey=Math.round(.2126*image.data[i]+.7152*image.data[i+1]+.0722*image.data[i+2]);image.data[i]=grey;image.data[i+1]=grey;image.data[i+2]=grey;}
    local.putImageData(image,0,0);ctx.drawImage(temp,crop.x,crop.y,crop.width,crop.height,x,y,slot.width,slot.height);
   }finally{temp.width=1;temp.height=1;}
  }else ctx.drawImage(asset.canvas,crop.x,crop.y,crop.width,crop.height,x,y,slot.width,slot.height);
 }else{
  ctx.fillStyle=paper;ctx.fillRect(x,y,slot.width,slot.height);
  ctx.globalAlpha=.16;ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(x+18,y+18,slot.width-36,slot.height-36);
  ctx.beginPath();ctx.moveTo(x+30,y+slot.height*.75);ctx.lineTo(x+slot.width*.38,y+slot.height*.38);ctx.lineTo(x+slot.width*.6,y+slot.height*.63);ctx.lineTo(x+slot.width*.75,y+slot.height*.48);ctx.lineTo(x+slot.width-30,y+slot.height*.75);ctx.stroke();
  ctx.globalAlpha=.75;ctx.fillStyle=ink;ctx.font='400 22px "WeddingSans"';ctx.textAlign="center";ctx.fillText(slot.label,0,y+slot.height-45);
 }
 ctx.restore();
}

