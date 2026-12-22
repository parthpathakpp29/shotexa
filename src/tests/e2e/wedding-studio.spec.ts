import {waitForWeddingPreview} from "../helpers/wedding-preview";
import { test, expect, type Page , isPreviewReviewBootstrap} from "../helpers/preview-test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { PNG } from "pngjs";
import { WEDDING_PAGES } from "../../config/wedding";
import { WEDDING_TEMPLATES } from "../../core/wedding/catalog";
import { weddingPreviewLink } from "../../core/wedding/discovery";

const capture=process.env.CAPTURE_WEDDING==="1";
const evidence=process.env.WEDDING_EVIDENCE_DIR??"docs/wedding-studio/evidence";
function save(name:string,bytes:Buffer) { if(capture) { mkdirSync(evidence,{recursive:true}); writeFileSync(evidence+"/"+name,bytes); } }
async function ready(page:Page) { await expect(page.getByRole("button",{name:/^Download (PNG|JPG|PDF)$/})).toBeEnabled({timeout:30000}); }
async function download(page:Page,format:"png"|"jpg"|"pdf") {
 await page.getByRole("combobox",{name:"File format",exact:true}).selectOption(format); await ready(page);
 const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download "+format.toUpperCase(),exact:true}).click()]);
 return readFileSync((await file.path())!);
}
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem("shotexa.analytics-consent.v1","rejected"));
});

test("all ten Wedding pages preselect correctly and serve crawlable previews",async({page,request})=>{
 const titles=new Set<string>();
 for(const config of WEDDING_PAGES) {
  const response=await request.get(config.path); expect(response.ok()).toBe(true);
  const html=await response.text();
  expect(html).toContain(config.h1); expect(html).toContain("/wedding/previews/"); expect(html).toContain(config.faqs[0].q);
  await page.goto(config.path);
  if (config.deferEditor) await page.getByRole("button", { name: "Open editor", exact: true }).click();
  await ready(page);
  await expect(page.locator("h1")).toHaveText(config.h1);
  await expect(page.getByLabel("Occasion",{exact:true})).toHaveValue(config.occasion);
  expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(new RegExp(config.path+"$"));
  titles.add(await page.title());
  if(config.occasion==="Welcome Board") await expect(page.getByRole("combobox",{name:"Print size",exact:true})).toHaveValue("a3");
 }
 await page.setViewportSize({width:1024,height:768});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(titles.size).toBe(10);
 const sitemap=await request.get("/sitemap.xml"); for(const config of WEDDING_PAGES) expect(await sitemap.text()).toContain(config.path);
 for(const t of WEDDING_TEMPLATES) { const asset=await request.get(weddingPreviewLink(t.id)); expect(asset.ok()).toBe(true); expect(asset.headers()["content-type"]).toContain(t.edition ? "image/webp" : "image/svg+xml"); }
});

test("Hindi and English downloads retain pixels, JPG encoding and exact PDF print dimensions",async({page,browserName})=>{
 const outbound:string[]=[]; const uploads:string[]=[];
 const origin=new URL(process.env.E2E_BASE_URL ?? "http://localhost:3100").origin;
 page.on("request",request=>{ if(new URL(request.url()).origin!==origin && new URL(request.url()).protocol!=="data:" && !isPreviewReviewBootstrap(request)) outbound.push(request.url()); if(!["GET","HEAD"].includes(request.method())) uploads.push(request.url()); });
 await page.goto("/wedding-invitation-maker"); await ready(page);
 await page.getByRole("combobox",{name:"Date language",exact:true}).selectOption("hi");
 await page.getByRole("button",{name:"Use Hindi sample wording",exact:true}).click();
 await page.getByRole("textbox",{name:"First name",exact:true}).fill("श्रद्धा");
 await page.getByRole("textbox",{name:"Second name",exact:true}).fill("क्षितिज");
 await page.getByRole("textbox",{name:"Invitation message",exact:true}).fill("सपरिवार पधारकर आशीर्वाद दें।\nJoin us for our wedding.");
 await ready(page);
 const png=await download(page,"png"); const pixels=PNG.sync.read(png);
 expect([pixels.width,pixels.height]).toEqual([1500,2100]);
 save("hindi-english-"+browserName+".png",png);
 const jpg=await download(page,"jpg"); expect(jpg.subarray(0,3)).toEqual(Buffer.from([255,216,255])); save("hindi-english-"+browserName+".jpg",jpg);
 const jpgSize=await page.evaluate(async(bytes)=>{const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:"image/jpeg"}));const result=[bitmap.width,bitmap.height];bitmap.close();return result;},Array.from(jpg));
 expect(jpgSize).toEqual([1500,2100]);
 const pdfBytes=await download(page,"pdf"); save("hindi-english-"+browserName+".pdf",pdfBytes);
 const pdf=await PDFDocument.load(pdfBytes); expect(pdf.getPageCount()).toBe(1);
 expect(pdf.getPage(0).getWidth()).toBeCloseTo(360,3); expect(pdf.getPage(0).getHeight()).toBeCloseTo(504,3);
 // Decode the actual PDF image XObject and compare every RGB pixel with the downloaded PNG.
 const objects=pdf.getPage(0).node.Resources()!.lookup(PDFName.of("XObject"));
 let checked=false;
 if(objects && "entries" in objects) for(const [,ref] of (objects as import("pdf-lib").PDFDict).entries()) {
   const image=pdf.context.lookup(ref);
   if(image instanceof PDFRawStream && image.dict.get(PDFName.of("Subtype"))===PDFName.of("Image")) {
    const decoded=decodePDFRawStream(image).decode();
    expect(decoded.length).toBe(1500*2100*3);
    let mismatch=0; for(let i=0;i<1500*2100;i++) for(let c=0;c<3;c++) if(decoded[i*3+c]!==pixels.data[i*4+c]) mismatch++;
    expect(mismatch).toBe(0); checked=true;
   }
 }
 expect(checked).toBe(true);
 expect(outbound).toEqual([]); expect(uploads).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain("श्रद्धा");
 await waitForWeddingPreview(page);await expect(page.locator("#wedding-editor").getByRole("alert")).toHaveCount(0);
 if(capture) await page.locator("#wedding-editor").screenshot({path:evidence+"/editor-"+browserName+".png"});
});

test("all designs render, photo stays local, styling and long text remain usable on mobile",async({page,browserName})=>{
 await page.setViewportSize({width:390,height:844});
 const errors:string[]=[]; page.on("pageerror",error=>errors.push(error.message));
 await page.goto("/haldi-invitation-maker"); await ready(page);
 for(const template of WEDDING_TEMPLATES) {
  await page.getByLabel("Occasion",{exact:true}).selectOption(template.occasion);
  await page.locator("#wedding-editor").getByRole("button",{name:template.name,exact:false}).click();
  await ready(page);
  // The gallery card for the same design is also pressed, so count within the editor.
  await expect(page.locator('#wedding-editor [aria-pressed="true"]')).toHaveCount(1);
 }
 await page.getByLabel("Occasion",{exact:true}).selectOption("Mehndi");
 await page.getByRole("textbox",{name:"First name",exact:true}).fill("A very long first name with many family names");
 await page.getByRole("textbox",{name:"Second name",exact:true}).fill("प्रज्ञा एवं परिवार");
 await page.getByRole("textbox",{name:"Venue",exact:true}).fill("Gulmohar Bagh\nCivil Lines, Jaipur, Rajasthan");
 await page.getByRole("combobox",{name:"Font style",exact:true}).selectOption("sans");
 await page.getByLabel("Text colour",{exact:true}).fill("#243d30");
 const photo=new PNG({width:80,height:80}); for(let i=0;i<photo.data.length;i+=4) photo.data.set([185,80,98,255],i);
 await page.getByLabel("Optional photo",{exact:true}).setInputFiles({name:"local-photo.png",mimeType:"image/png",buffer:PNG.sync.write(photo)});
 await ready(page); await expect(page.getByRole("button",{name:"Remove photo",exact:true})).toBeVisible();
 const output=await download(page,"png"); save("mobile-photo-"+browserName+".png",output);
 expect(PNG.sync.read(output).width).toBe(1500);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole("button",{name:"Remove photo",exact:true}).click(); await ready(page);
 await page.getByRole("textbox",{name:"Invitation message",exact:true}).fill("W".repeat(240)); await page.getByRole("slider",{name:/Text size/}).fill("1.2");
 await waitForWeddingPreview(page);await expect(page.locator("#wedding-editor").getByRole("alert")).toContainText("Message"); await expect(page.getByRole("button",{name:"Download PNG",exact:true})).toBeDisabled();
 await page.getByRole("textbox",{name:"Invitation message",exact:true}).fill("Please join us."); await ready(page);
 await page.getByLabel("Optional photo",{exact:true}).setInputFiles({name:"bad.svg",mimeType:"image/svg+xml",buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')});
 await expect(page.getByRole("status").filter({hasText:"Choose a PNG, JPG or WebP photo."})).toBeVisible();
 expect(errors).toEqual([]);
 if(capture) await page.screenshot({path:evidence+"/mobile-controls-"+browserName+".png",fullPage:false});
 await page.setViewportSize({width:360,height:800});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator("#wedding-preview").scrollIntoViewIfNeeded();
 if(capture) await page.screenshot({path:evidence+"/mobile-preview-"+browserName+".png",fullPage:false});
});

test("A4 and A3 PDFs have actual-size page boxes and bounded image dimensions",async({page,browserName})=>{
 await page.goto("/wedding-welcome-poster-maker"); await ready(page);
 for(const [size,width,height,mmW,mmH] of [["a4",2480,3508,210,297],["a3",2806,3969,297,420]] as const) {
  await page.getByRole("combobox",{name:"Print size",exact:true}).selectOption(size); await ready(page);
  const bytes=await download(page,"pdf"); const pdf=await PDFDocument.load(bytes); const p=pdf.getPage(0);
  expect(p.getWidth()).toBeCloseTo(mmW*72/25.4,3);expect(p.getHeight()).toBeCloseTo(mmH*72/25.4,3);
  const images=pdf.context.enumerateIndirectObjects().filter(([,object])=>object instanceof PDFRawStream && object.dict.get(PDFName.of("Subtype"))===PDFName.of("Image"));
  expect(images.some(([,object])=>object instanceof PDFRawStream && object.dict.get(PDFName.of("Width"))?.toString()===String(width) && object.dict.get(PDFName.of("Height"))?.toString()===String(height))).toBe(true);
  if(browserName==="chromium") save("welcome-"+size+".pdf",bytes);
 }
});


test("a five-event bilingual itinerary preserves order and exports on mobile", async ({ page }) => {
 const sends:string[] = [];
 page.on("request", request => {
   if (!["GET", "HEAD"].includes(request.method())) sends.push(request.url());
 });
 await page.setViewportSize({ width: 390, height: 844 });
 await page.goto("/wedding-itinerary-maker");
 await expect(page.getByTestId("wedding-preview")).toHaveCount(0);
 await page.getByRole("button", { name: "Use The Wedding Weekend template", exact: true }).click();
 await ready(page);
 await page.getByLabel("Date language").selectOption("hi");
 await page.getByRole("button", { name: "Use Hindi sample wording", exact: true }).click();
 const add = page.getByRole("button", { name: "Add event", exact: true });
 await add.click();
 await expect(add).toBeDisabled();
 await page.getByLabel("Event 5 name", { exact: true }).fill("परिवारों का स्वागत · Family welcome");
 await page.getByLabel("Event 5 date", { exact: true }).fill("2027-10-08");
 await page.getByLabel("Event 5 time", { exact: true }).fill("शाम ७:३० बजे · Dinner follows");
 const venue = "The Lakeside Pavilion, East Gate of Chand Bagh Palace, opposite the Heritage Courtyard";
 await page.getByLabel("Event 5 venue", { exact: true }).fill(venue);
 await page.getByRole("button", { name: "Move Event 5 up", exact: true }).click();
 await expect(page.getByLabel("Event 4 venue", { exact: true })).toHaveValue(venue);
 await page.getByLabel("Occasion", { exact: true }).selectOption("Wedding");
 await ready(page);
 await page.getByLabel("Occasion", { exact: true }).selectOption("Wedding Itinerary");
 await ready(page);
 await expect(page.getByLabel("Event 4 name", { exact: true })).toHaveValue("परिवारों का स्वागत · Family welcome");
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 const png = PNG.sync.read(await download(page, "png"));
 expect([png.width, png.height]).toEqual([1500, 2100]);
 expect((await download(page, "jpg")).subarray(0, 3)).toEqual(Buffer.from([255, 216, 255]));
 const pdf = await PDFDocument.load(await download(page, "pdf"));
 expect(pdf.getPageCount()).toBe(1);
 expect(pdf.getPage(0).getWidth()).toBeCloseTo(360, 3);
 expect(pdf.getPage(0).getHeight()).toBeCloseTo(504, 3);
 await page.getByRole("button", { name: "Remove Event 3", exact: true }).click();
 await expect(add).toBeEnabled();
 await expect(page.getByLabel("Event 3 venue", { exact: true })).toHaveValue(venue);
 expect(sends).toEqual([]);
});

