import {test,expect,type Page, isPreviewReviewBootstrap} from "../helpers/preview-test";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {PNG} from "pngjs";
import {PDFDocument,PDFName,PDFRawStream,PDFDict,decodePDFRawStream} from "pdf-lib";
import {WEDDING_PAGES} from "../../config/wedding";
import {WEDDING_TEMPLATES} from "../../core/wedding/catalog";
import {featuredWeddingTemplate,orderWeddingTemplates} from "../../core/wedding/discovery";
const capture=process.env.CAPTURE_WEDDING_UI==="1",root=process.env.WEDDING_EVIDENCE_DIR??"docs/wedding-studio/ui-review/evidence";
function save(name:string,data:Buffer){if(capture){mkdirSync(root,{recursive:true});writeFileSync(root+"/"+name,data);}}
async function ready(page:Page){await expect(page.getByRole("button",{name:/^Download (PNG|JPG|PDF)$/})).toBeEnabled({timeout:30000});}
async function download(page:Page,format:"png"|"jpg"|"pdf"){await page.getByRole("combobox",{name:"File format",exact:true}).selectOption(format);await ready(page);const [d]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download "+format.toUpperCase(),exact:true}).click()]);return readFileSync((await d.path())!);}
async function allImages(page:Page){for(const img of await page.locator("#wedding-gallery img, main > header img").all()){await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty("complete",true);expect(await img.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);}}
const screenshot=async(page:Page,name:string,fullPage=false)=>{if(capture){mkdirSync(root,{recursive:true});await page.screenshot({path:root+"/"+name,type:"jpeg",quality:86,fullPage});}};
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem("shotexa.analytics-consent.v1","rejected"));});
for(const config of WEDDING_PAGES)test(config.h1+" exposes clear discovery, crawlable metadata and desktop/mobile page layouts",async({page,request,browserName})=>{
 const response=await request.get(config.path);expect(response.ok()).toBe(true);const html=await response.text();expect(html).toContain("/wedding/previews/");expect(html).toContain("Use this design");expect(html).toContain(config.faqs[0].q);
 const expected=config.occasion==="Wedding"?WEDDING_TEMPLATES:WEDDING_TEMPLATES.filter(t=>t.occasion===config.occasion),ordered=orderWeddingTemplates(expected);
 for(const [name,width,height] of [["desktop",1440,1100],["mobile",390,844]] as const){
  await page.setViewportSize({width,height});await page.goto(config.path);if(config.deferEditor)await page.getByRole("button",{name:"Open editor",exact:true}).click();await ready(page);
  await expect(page.locator("h1")).toHaveText(config.h1);await expect(page.locator("h1")).toHaveCount(1);await expect(page).toHaveTitle(config.title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content",config.description);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(new RegExp(config.path+"$"));
  await expect(page.getByTestId("wedding-preview")).toHaveAttribute("data-template-id",featuredWeddingTemplate(config.occasion).id);
  await expect(page.locator('#wedding-gallery figure')).toHaveCount(expected.length);
  expect(await page.locator('#wedding-gallery figure').first().getAttribute("data-template-id")).toBe(ordered[0].id);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const strip=page.getByRole("group",{name:"Templates",exact:true});const visible=strip.getByRole("button").first();await expect(visible).toHaveAttribute("aria-pressed","true");
  const choices=WEDDING_TEMPLATES.filter(t=>t.occasion===config.occasion).length;await expect(strip.getByRole("button")).toHaveCount(choices);
  // An occasion with one design has no second thumbnail to align with.
  if(choices>1){const first=await visible.locator("img").boundingBox(),second=await strip.getByRole("button").nth(1).locator("img").boundingBox();expect(Math.abs(first!.y-second!.y)).toBeLessThan(2);}
  const navigation=page.getByRole("navigation",{name:"Wedding Studio occasions"});for(const other of WEDDING_PAGES.filter(p=>p.path!==config.path))await expect(navigation.getByRole("link",{name:other.h1,exact:true})).toHaveAttribute("href",other.path);
  if(name==="desktop")await expect(page.locator('header').first().getByRole("link",{name:"Wedding Studio",exact:true})).toHaveAttribute("href","/wedding-invitation-maker");
  else{await page.getByRole("button",{name:"Open menu",exact:true}).click();await expect(page.getByRole('navigation',{name:'Mobile',exact:true}).getByRole("link",{name:"Wedding Studio",exact:true})).toBeVisible();await page.keyboard.press("Escape");}
  if(browserName==="chromium"&&capture){
   const slug=config.path.slice(1);await allImages(page);await page.evaluate(()=>scrollTo(0,0));await screenshot(page,slug+"-"+name+"-landing.jpg");await screenshot(page,slug+"-"+name+"-full-page.jpg",true);
   await page.locator('#wedding-gallery').evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-88));await screenshot(page,slug+"-"+name+"-gallery.jpg");
   await page.locator('#wedding-gallery').screenshot({path:root+"/"+slug+"-"+name+"-gallery-full.jpg",type:"jpeg",quality:86});
   await page.locator('#wedding-editor').evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-80));await screenshot(page,slug+"-"+name+"-editor.jpg");
   await page.locator('#wedding-preview').evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-80));await screenshot(page,slug+"-"+name+"-preview.jpg");
  }
 }
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.ok()).toBe(true);expect(await sitemap.text()).toContain(config.path);
});
for(const [name,width,height] of [["desktop",1440,1100],["mobile",390,844]] as const)test(name+" gallery to edit, customise, independent photos and real bilingual PNG/JPG/PDF downloads",async({page,browserName})=>{
 const external:string[]=[],uploads:string[]=[],errors:string[]=[];const origin=new URL(process.env.E2E_BASE_URL??"http://localhost:3100").origin;
 page.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&u.protocol!=="data:"&&!isPreviewReviewBootstrap(r))external.push(r.url());if(!['GET','HEAD'].includes(r.method()))uploads.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height});await page.goto('/wedding-invitation-maker');await ready(page);
 await page.getByRole('textbox',{name:'First name',exact:true}).fill('Chandrashekhar Sharma');await page.getByRole('textbox',{name:'Second name',exact:true}).fill('Mrinalini Vishwanathan');await page.getByRole('textbox',{name:'Venue',exact:true}).fill('Our family garden, Jaipur');
 await page.getByRole('link',{name:'Browse 60 designs',exact:false}).click();await page.getByRole('button',{name:'Use Polaroid Save the Date template',exact:true}).click();await ready(page);
 await expect(page.getByTestId('wedding-preview')).toHaveAttribute('data-template-id','polaroid-save-the-date');await expect(page.locator('#wedding-editor')).toBeFocused();
 await expect(page.getByRole('textbox',{name:'First name',exact:true})).toHaveValue('Chandrashekhar Sharma');await expect(page.getByRole('textbox',{name:'Venue',exact:true})).toHaveValue('Our family garden, Jaipur');
 await expect(page.getByRole('button',{name:'Remove couple photo',exact:true})).toHaveCount(0);
 await page.getByLabel('Couple photo',{exact:true}).setInputFiles('public/wedding/demos/wedding.webp');await ready(page);await expect(page.getByRole('slider',{name:'Couple photo zoom',exact:true})).toBeVisible();await page.getByLabel('Memory photo',{exact:true}).setInputFiles('public/wedding/demos/detail.webp');await ready(page);await expect(page.getByRole('slider',{name:'Memory photo zoom',exact:true})).toBeVisible();
 await page.getByRole('slider',{name:'Couple photo zoom',exact:true}).fill('1.25');await page.getByRole('slider',{name:'Couple photo horizontal position',exact:true}).fill('35');await ready(page);
 await page.getByRole('combobox',{name:'Date language',exact:true}).selectOption('hi');await page.getByRole('button',{name:'Use Hindi sample wording',exact:true}).click();await page.getByRole('textbox',{name:'First name',exact:true}).fill('चन्द्रशेखर शर्मा');await page.getByRole('textbox',{name:'Second name',exact:true}).fill('मृणालिनी विश्वनाथन');await ready(page);
 await page.getByRole('textbox',{name:'Venue',exact:true}).fill('जयपुर · Jaipur');await page.getByRole('textbox',{name:'Invitation message',exact:true}).fill('सपरिवार पधारें · Join us');
 await page.getByRole('slider',{name:'Text size',exact:false}).fill('1.05');await page.getByLabel('Text colour',{exact:true}).fill('#61371f');await ready(page);
 const pngBytes=await download(page,'png'),png=PNG.sync.read(pngBytes);expect([png.width,png.height]).toEqual([1500,2100]);const jpg=await download(page,'jpg');expect(jpg.subarray(0,3)).toEqual(Buffer.from([255,216,255]));const pdfBytes=await download(page,'pdf'),pdf=await PDFDocument.load(pdfBytes);expect(pdf.getPage(0).getWidth()).toBeCloseTo(360,3);expect(pdf.getPage(0).getHeight()).toBeCloseTo(504,3);
 const dict=pdf.getPage(0).node.Resources()!.lookup(PDFName.of('XObject')) as PDFDict;let found=false;
 for(const [,ref] of dict.entries()){const stream=pdf.context.lookup(ref);if(stream instanceof PDFRawStream&&stream.dict.get(PDFName.of('Subtype'))===PDFName.of('Image')){const data=decodePDFRawStream(stream).decode();expect(data.length).toBe(1500*2100*3);let diff=0;for(let i=0;i<1500*2100;i++)for(let c=0;c<3;c++)if(data[i*3+c]!==png.data[i*4+c])diff++;expect(diff).toBe(0);found=true;}}expect(found).toBe(true);
 await page.getByRole('button',{name:'Use Editorial Triptych template',exact:true}).click();await ready(page);await expect(page.getByRole('slider',{name:'Portrait photo zoom',exact:true})).toHaveValue('1.25');await expect(page.getByRole('button',{name:'Remove couple photo',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Use Polaroid Save the Date template',exact:true}).click();await ready(page);await expect(page.getByRole('slider',{name:'Couple photo horizontal position',exact:true})).toHaveValue('35');
 if(name==='mobile'){await page.getByRole('link',{name:'Review & download',exact:false}).click();await expect(page.getByTestId('wedding-preview')).toBeInViewport();await page.getByRole('button',{name:'Download PDF',exact:true}).scrollIntoViewIfNeeded();await expect(page.getByRole('button',{name:'Download PDF',exact:true})).toBeInViewport();}
 if(browserName==='chromium'){save(name+'-journey.png',pngBytes);save(name+'-journey.jpg',jpg);save(name+'-journey.pdf',pdfBytes);await page.locator('#wedding-preview').evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-80));await screenshot(page,name+'-edited-preview.jpg');}
 expect(external).toEqual([]);expect(uploads).toEqual([]);expect(errors).toEqual([]);expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('चन्द्रशेखर');
});
