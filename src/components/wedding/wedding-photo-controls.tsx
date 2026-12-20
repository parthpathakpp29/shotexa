"use client";
import { useEffect,useRef,useState,type Dispatch,type SetStateAction } from "react";
import { DEFAULT_PHOTO_CROP,type PhotoCrop,type WeddingPhotos } from "@/core/wedding/photos";
import type { PhotoSlot } from "@/core/wedding/modern";
import { releaseCanvas,weddingPhoto } from "@/core/wedding/render";
import styles from "./wedding.module.css";

export function useWeddingPhotoSlots(notify:Dispatch<SetStateAction<string>>){
 const [photos,setPhotos]=useState<WeddingPhotos>({});
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<{id?:string;message:string}>();
 const resources=useRef<{photos:WeddingPhotos;sequence:number;mounted:boolean;controller?:AbortController}>({photos:{},sequence:0,mounted:true});
 useEffect(()=>{
  const owned=resources.current;owned.mounted=true;
  return ()=>{owned.mounted=false;owned.sequence++;owned.controller?.abort();for(const asset of Object.values(owned.photos))releaseCanvas(asset.canvas);owned.photos={};};
 },[]);
 function publish(next:WeddingPhotos){resources.current.photos=next;setPhotos(next);}
 async function replace(id:string,file:File){
  const owned=resources.current,sequence=++owned.sequence;setBusy(true);setError(undefined);notify("");
  try{
   const canvas=await weddingPhoto(file);
   if(!owned.mounted||sequence!==owned.sequence){releaseCanvas(canvas);return;}
   const old=owned.photos[id];
   publish({...owned.photos,[id]:{canvas,crop:{...DEFAULT_PHOTO_CROP},name:file.name}});
   if(old)releaseCanvas(old.canvas);
   notify("Photo replaced locally. Adjust its crop below.");
  }catch(error){if(owned.mounted&&sequence===owned.sequence){const message=error instanceof Error?error.message:"Photo could not be opened.";setError({id,message});notify(message);}}
  finally{if(owned.mounted&&sequence===owned.sequence)setBusy(false);}
 }
 function remove(id:string){
  const owned=resources.current,old=owned.photos[id];if(!old)return;
  const next={...owned.photos};delete next[id];setError(current=>current?.id===id?undefined:current);publish(next);releaseCanvas(old.canvas);notify("Photo removed from this slot.");
 }
 function crop(id:string,key:keyof PhotoCrop,value:number){
  const owned=resources.current,asset=owned.photos[id];if(!asset)return;
  publish({...owned.photos,[id]:{...asset,crop:{...asset.crop,[key]:value}}});notify("");
 }
 function reset(id:string){const owned=resources.current,asset=owned.photos[id];if(asset)publish({...owned.photos,[id]:{...asset,crop:{...DEFAULT_PHOTO_CROP}}});}
 async function samples(slots:PhotoSlot[]){
  const owned=resources.current,sequence=++owned.sequence,controller=new AbortController();
  owned.controller?.abort();owned.controller=controller;setBusy(true);setError(undefined);notify("Loading optional demo photos from Shotexa…");
  const next:WeddingPhotos={};let committed=false;
  try{
   for(const slot of slots){
    if (!slot.demo) continue;
    const response=await fetch(slot.demo,{signal:controller.signal});if(!response.ok)throw new Error("Demo photo could not be loaded.");
    const blob=await response.blob(),canvas=await weddingPhoto(new File([blob],slot.id+"-demo.webp",{type:"image/webp"}));
    next[slot.id]={canvas,crop:{...(slot.demoCrop??DEFAULT_PHOTO_CROP)},name:"Optional demo photo"};
   }
   if(!owned.mounted||sequence!==owned.sequence)return;
   const old=owned.photos;publish({...old,...next});committed=true;
   for(const id of Object.keys(next))if(old[id])releaseCanvas(old[id].canvas);
   notify("Demo photos loaded. Every slot can be replaced or removed independently.");
  }catch(error){if(owned.mounted&&sequence===owned.sequence&&!controller.signal.aborted){const message=error instanceof Error?error.message:"Demo photos are unavailable.";setError({message});notify(message);}}
  finally{
   if(!committed)for(const asset of Object.values(next))releaseCanvas(asset.canvas);
   if(owned.mounted&&sequence===owned.sequence)setBusy(false);
  }
 }
 return {photos,busy,error,replace,remove,crop,reset,samples};
}
export function WeddingPhotoSlotControls({slots,controls,disabled,hideEmptyFrames=false}:{slots:PhotoSlot[];controls:ReturnType<typeof useWeddingPhotoSlots>;disabled:boolean;hideEmptyFrames?:boolean}){
 return <fieldset disabled={disabled||controls.busy}>
  <legend>{slots.every(slot => slot.role === "logo") ? "Your business logo" : "Your photographs"}</legend>
  <p className={styles.hint}>Each slot is independent. Photos stay in this tab. PNG, JPG or WebP · up to 20 MB / 20 MP each.</p>
  {slots.some(slot => slot.demo) && <>
    <button type="button" className={styles.textButton} onClick={()=>void controls.samples(slots)}>Use optional demo photos</button>
    <p className={styles.hint}>Demo photos replace the photos in this design. Every frame can be replaced with your own image.</p>
  </>}
  {controls.error&&!controls.error.id&&<p className={styles.fieldError}>{controls.error.message}</p>}
  {slots.map(slot=>{
   const asset=controls.photos[slot.id];
   return <section key={slot.id} className={styles.photoSlot} aria-label={slot.label+" controls"}>
    <h3>{slot.label}</h3>
    <label className={styles.field}>{asset ? (slot.role === "logo" ? "Replace logo" : "Replace photo") : (slot.role === "logo" ? "Choose logo" : "Choose photo")}<input aria-label={slot.label} aria-invalid={controls.error?.id===slot.id||undefined} aria-describedby={controls.error?.id===slot.id?"wedding-photo-"+slot.id+"-error":undefined} type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)void controls.replace(slot.id,file);}} /></label>
    {controls.error?.id===slot.id&&<p id={"wedding-photo-"+slot.id+"-error"} className={styles.fieldError}>{controls.error.message}</p>}
    {slot.monochrome&&<p className={styles.hint}>This slot renders in black and white; your source photo is preserved.</p>}
    {asset ? <>
     <p className={styles.hint}>{asset.name}</p>
     {slot.fit !== "contain" && <>
     <label className={styles.field}>Zoom · {asset.crop.zoom.toFixed(2)}×<input aria-label={slot.label+" zoom"} type="range" min="1" max="3" step=".05" value={asset.crop.zoom} onChange={event=>controls.crop(slot.id,"zoom",Number(event.target.value))} /></label>
     <label className={styles.field}>Left / right · {Math.round(asset.crop.x)}%<input aria-label={slot.label+" horizontal position"} type="range" min="0" max="100" step="1" value={asset.crop.x} onChange={event=>controls.crop(slot.id,"x",Number(event.target.value))} /></label>
     <label className={styles.field}>Up / down · {Math.round(asset.crop.y)}%<input aria-label={slot.label+" vertical position"} type="range" min="0" max="100" step="1" value={asset.crop.y} onChange={event=>controls.crop(slot.id,"y",Number(event.target.value))} /></label>
     <p className={styles.hint}>Zoom creates room to move the crop. Rounded corners and frame angles follow the design.</p>
     </>}
     <div className={styles.photoActions}>{slot.fit !== "contain" && <button type="button" className={styles.textButton} onClick={()=>controls.reset(slot.id)}>Reset {slot.label.toLowerCase()} crop</button>}<button type="button" className={styles.textButton} onClick={()=>controls.remove(slot.id)}>Remove {slot.label.toLowerCase()}</button></div>
    </> : <p className={styles.hint}>{slot.role === "logo" ? "Optional. A transparent PNG keeps its original background." : hideEmptyFrames ? "Optional. Choose a local image to add it to the design." : "Empty photo frame. Choose a local image to fill it."}</p>}
   </section>;
  })}
 </fieldset>;
}

