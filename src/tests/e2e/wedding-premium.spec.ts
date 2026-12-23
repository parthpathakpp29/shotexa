import {waitForWeddingPreview} from "../helpers/wedding-preview";
import { test,expect,type Page , isPreviewReviewBootstrap} from "../helpers/preview-test";
import { mkdirSync,readFileSync,writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import { PDFDocument,PDFName,PDFRawStream,PDFDict,decodePDFRawStream } from "pdf-lib";
import { PREMIUM_TEMPLATES,premiumLayout } from "../../core/wedding/premium";
const evidence="docs/wedding-studio/premium/evidence";
const capture=process.env.CAPTURE_PREMIUM==="1";
const save=(name:string,bytes:Buffer)=>{if(capture){mkdirSync(evidence,{recursive:true});writeFileSync(evidence+"/"+name,bytes);}};
async function ready(page:Page){await expect(page.getByRole("button",{name:/^Download (PNG|JPG|PDF)$/})).toBeEnabled({timeout:30000});}
async function choose(page:Page,id:string){
 const template=PREMIUM_TEMPLATES.find(t=>t.id===id)!;
 await ready(page); // An occasion chosen before hydration is reset.
 await page.getByLabel("Occasion",{exact:true}).selectOption(template.occasion);
 await page.locator("#wedding-editor").getByRole("button",{name:new RegExp(template.name)}).click();
 await ready(page);await expect(page.getByTestId("wedding-preview")).toHaveAttribute("data-template-id",id);
}
async function downloaded(page:Page,format:"png"|"jpg"|"pdf"){
 await page.getByRole("combobox",{name:"File format",exact:true}).selectOption(format);await ready(page);
 const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download "+format.toUpperCase(),exact:true}).click()]);
 return readFileSync((await file.path())!);
}
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem("shotexa.analytics-consent.v1","rejected"));});
test("five premium designs render editable English fields and export real PNGs",async({page,browserName})=>{
 await page.goto("/wedding-invitation-maker");await ready(page);
 for(const template of PREMIUM_TEMPLATES){
  await choose(page,template.id);
  await page.getByRole("button",{name:"Use English sample wording",exact:true}).click();await ready(page);
  await expect(page.getByRole("textbox",{name:"Intro line",exact:true})).not.toHaveValue("");
  await expect(page.getByRole("textbox",{name:"Event title",exact:true})).not.toHaveValue("");
  const before=await page.getByTestId("wedding-preview").evaluate((el:HTMLCanvasElement)=>el.toDataURL());
  await page.getByRole("textbox",{name:"Extra note / tagline",exact:true}).fill("A celebration to remember");await ready(page);
  expect(await page.getByTestId("wedding-preview").evaluate((el:HTMLCanvasElement)=>el.toDataURL())).not.toBe(before);
  const bytes=await downloaded(page,"png");const png=PNG.sync.read(bytes);
  expect([png.width,png.height]).toEqual([1500,2100]);
  if(browserName==="chromium")save(template.id+"-english.png",bytes);
  const photo=new PNG({width:40,height:40});for(let i=0;i<photo.data.length;i+=4)photo.data.set([185,80,98,255],i);
  await page.getByLabel("Optional photo",{exact:true}).setInputFiles({name:"slot.png",mimeType:"image/png",buffer:PNG.sync.write(photo)});await ready(page);
  const slot=premiumLayout(template.id,true).photo!;
  expect(await page.getByTestId("wedding-preview").evaluate((el:HTMLCanvasElement,slot)=>[...el.getContext("2d")!.getImageData(Math.round(slot.x*el.width/1000),Math.round(slot.y*el.height/1400),1,1).data],slot)).toEqual([185,80,98,255]);
  await page.getByRole("button",{name:"Remove photo",exact:true}).click();await ready(page);
 }
});
test("Hindi edits and a local photo survive PNG/JPG/PDF downloads with exact embedded pixels",async({page,browserName})=>{
 const external:string[]=[],uploads:string[]=[],errors:string[]=[];
 const origin=new URL(process.env.E2E_BASE_URL??"http://localhost:3100").origin;
 page.on("request",request=>{if(new URL(request.url()).origin!==origin && new URL(request.url()).protocol!=="data:" && !isPreviewReviewBootstrap(request))external.push(request.url());if(!["GET","HEAD"].includes(request.method()))uploads.push(request.url());});
 page.on("pageerror",error=>errors.push(error.message));
 await page.goto("/wedding-invitation-maker");await choose(page,"champagne-elegance");
 await page.getByRole("combobox",{name:"Date language",exact:true}).selectOption("hi");
 await page.getByRole("button",{name:"Use Hindi sample wording",exact:true}).click();
 await page.getByRole("textbox",{name:"First name",exact:true}).fill("श्रद्धा");
 await page.getByRole("textbox",{name:"Second name",exact:true}).fill("क्षितिज");
 await page.getByRole("textbox",{name:"Intro line",exact:true}).fill("स्नेहपूर्ण आमंत्रण");
 await page.getByRole("textbox",{name:"Event title",exact:true}).fill("विवाह स्वागत समारोह");
 await page.getByRole("textbox",{name:"Invitation message",exact:true}).fill("सपरिवार पधारकर आशीर्वाद दें।");
 await page.getByRole("textbox",{name:"Extra note / tagline",exact:true}).fill("Together, forever");
 const photo=new PNG({width:80,height:100});for(let i=0;i<photo.data.length;i+=4)photo.data.set([185,80,98,255],i);
 await page.getByLabel("Optional photo",{exact:true}).setInputFiles({name:"synthetic-photo.png",mimeType:"image/png",buffer:PNG.sync.write(photo)});await ready(page);
 const pngBytes=await downloaded(page,"png"),png=PNG.sync.read(pngBytes);
 const centre=(525*1500+1170)*4;expect([...png.data.subarray(centre,centre+4)]).toEqual([185,80,98,255]);
 save("champagne-hindi-"+browserName+".png",pngBytes);
 const jpeg=await downloaded(page,"jpg");expect(jpeg.subarray(0,3)).toEqual(Buffer.from([255,216,255]));
 const pdfBytes=await downloaded(page,"pdf"),pdf=await PDFDocument.load(pdfBytes);
 expect(pdf.getPage(0).getWidth()).toBeCloseTo(360,3);expect(pdf.getPage(0).getHeight()).toBeCloseTo(504,3);
 const resources=pdf.getPage(0).node.Resources()!.lookup(PDFName.of("XObject")) as PDFDict;
 let verified=false;
 for(const [,ref] of resources.entries()){
  const stream=pdf.context.lookup(ref);
  if(stream instanceof PDFRawStream&&stream.dict.get(PDFName.of("Subtype"))===PDFName.of("Image")){
   const pixels=decodePDFRawStream(stream).decode();expect(pixels.length).toBe(1500*2100*3);
   let mismatch=0;for(let i=0;i<1500*2100;i++)for(let c=0;c<3;c++)if(pixels[i*3+c]!==png.data[i*4+c])mismatch++;
   expect(mismatch).toBe(0);verified=true;
  }
 }
 expect(verified).toBe(true);
 if(browserName==="chromium"){save("champagne-hindi.pdf",pdfBytes);save("champagne-hindi.jpg",jpeg);}
 await page.getByRole("button",{name:"Remove photo",exact:true}).click();await ready(page);
 expect(await page.getByTestId("wedding-preview").evaluate((el:HTMLCanvasElement)=>[...el.getContext("2d")!.getImageData(Math.round(el.width*.78),Math.round(el.height*.25),1,1).data])).not.toEqual([185,80,98,255]);
 expect(external).toEqual([]);expect(uploads).toEqual([]);expect(errors).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain("श्रद्धा");
});
test("premium mobile editing preserves wording and blocks unsafe overflow",async({page,browserName})=>{
 await page.setViewportSize({width:360,height:800});await page.goto("/wedding-invitation-maker");await choose(page,"nachde-nights");
 await expect(page.getByRole("textbox",{name:"Event subtitle",exact:true})).toHaveValue("NIGHT");
 await page.getByRole("textbox",{name:"Intro line",exact:true}).fill("Our family celebration");
 await page.getByRole("textbox",{name:"First name",exact:true}).fill("प्रज्ञा");
 await page.getByRole("textbox",{name:"Event subtitle",exact:true}).fill("A NIGHT TO REMEMBER");await ready(page);
 await page.getByRole("textbox",{name:"Extra note / tagline",exact:true}).fill("W".repeat(120));
 await waitForWeddingPreview(page);await expect(page.locator("#wedding-editor").getByRole("alert")).toContainText("Tagline");
 await expect(page.getByRole("button",{name:"Download PNG",exact:true})).toBeDisabled();
 await page.getByRole("textbox",{name:"Extra note / tagline",exact:true}).fill("Join us");await ready(page);
 await page.getByRole("textbox",{name:"Event subtitle",exact:true}).fill("NIGHT");await ready(page);
 await choose(page,"rajwada-courtyard");
 await expect(page.getByRole("textbox",{name:"First name",exact:true})).toHaveValue("प्रज्ञा");
 await expect(page.getByRole("textbox",{name:"Intro line",exact:true})).toHaveValue("Our family celebration");
 await page.getByRole("combobox",{name:"Print size",exact:true}).selectOption("a3");await ready(page);
 await expect(page.getByTestId("wedding-artwork-resolution")).toContainText("91 ppi");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole("combobox",{name:"Print size",exact:true}).selectOption("invitation");await ready(page);
 await page.locator("#wedding-preview").evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-80));
 if(capture){mkdirSync(evidence,{recursive:true});await page.screenshot({path:evidence+"/phone-"+browserName+".png"});}
});

