import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {PNG} from "pngjs";
import {validateWeddingPhoto} from "@/core/wedding/render";
const raster=PNG.sync.write(new PNG({width:12,height:9}));
const file=(data:Buffer,name:string,type:string)=>new File([new Uint8Array(data)],name,{type});
describe("local raster photo validation",()=>{
 it("accepts header-verified WebP from a picker that omits or generalises MIME",async()=>{
  const data=readFileSync("public/wedding/demos/wedding.webp");
  for(const type of ["","application/octet-stream","image/webp"]){const size=await validateWeddingPhoto(file(data,"wedding.webp",type));expect(size.format).toBe("webp");expect(size.width).toBeGreaterThan(0);}
 });
 it("accepts verified PNG with a missing MIME without trusting the filename",async()=>{
  expect(await validateWeddingPhoto(file(raster,"photo.bin",""))).toEqual({width:12,height:9,format:"png"});
 });
 it("rejects SVG and forged raster filenames with missing, generic or raster MIME",async()=>{
  const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  for(const type of ["","application/octet-stream","image/png","image/svg+xml"])await expect(validateWeddingPhoto(file(svg,"photo.webp",type))).rejects.toThrow("Choose a PNG, JPG or WebP");
  await expect(validateWeddingPhoto(file(raster,"photo.svg","image/svg+xml"))).rejects.toThrow("Choose a PNG, JPG or WebP");
 });
 it("enforces byte and decoded-dimension limits before image decoding",async()=>{
  await expect(validateWeddingPhoto(file(Buffer.alloc(20*1024*1024+1),"big.webp",""))).rejects.toThrow("20 MB");
  const large=Buffer.from(raster);large.writeUInt32BE(10000,16);large.writeUInt32BE(10000,20);
  await expect(validateWeddingPhoto(file(large,"large.png",""))).rejects.toThrow("20 megapixels");
 });
});
