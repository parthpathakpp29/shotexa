import { test, expect, type Page } from "../helpers/preview-test";
import { WEDDING_PAGES } from "../../config/wedding";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { PDFDocument } from "pdf-lib";
async function ready(page:Page){await expect(page.getByRole("button",{name:/^Download (PNG|JPG|PDF)$/})).toBeEnabled({timeout:30000});}
for(const config of WEDDING_PAGES)test(config.h1+" remains usable across phone, tablet and desktop widths",async({page})=>{
 await page.goto(config.path);if(config.deferEditor)await page.getByRole("button",{name:"Open editor",exact:true}).click();await ready(page);
 await expect(page.locator('header').first().getByRole('button',{name:/Choose screenshots/})).toHaveCount(0);
 await expect(page.locator('header').first().getByRole('link',{name:'Choose screenshots',exact:true})).toHaveCount(0);
 await expect(page.getByText('Names and event details are sample wording.',{exact:false})).toBeVisible();
 for(const width of [320,360,390,414,768,1024,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);const button=await page.getByRole('button',{name:/^Download (PNG|JPG|PDF)$/}).boundingBox();expect(button!.height).toBeGreaterThanOrEqual(44);}
 await expect(page.getByRole('link',{name:'Start personalising',exact:false})).toHaveAttribute('href','#wedding-editor');
});
for(const width of [320,1440])test('preview dialog, filtering and retained details at '+width+'px',async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/wedding-invitation-maker');await ready(page);
 await page.getByRole('textbox',{name:'First name',exact:true}).fill('Our own name');
 await page.getByRole('combobox',{name:'Filter designs by occasion',exact:true}).selectOption('Mehndi');
 const cards=page.locator('#wedding-gallery figure');await expect(cards).toHaveCount(8);
 const opener=page.getByRole('link',{name:'Preview Rangrez',exact:true});await opener.click();
 const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await expect(dialog.getByRole('heading',{name:'Rangrez',exact:true})).toBeVisible();await expect(dialog.getByRole('button',{name:'Close preview',exact:true})).toBeFocused();
 for(let i=0;i<7;i++){await page.keyboard.press('Tab');expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(opener).toBeFocused();
 await opener.click();await dialog.getByRole('button',{name:'Use This Design',exact:false}).click();await expect(dialog).toHaveCount(0);await ready(page);
 await expect(page.locator('#wedding-editor')).toBeFocused();await expect(page.getByTestId('wedding-preview')).toHaveAttribute('data-template-id','rangrez');await expect(page.getByRole('textbox',{name:'First name',exact:true})).toHaveValue('Our own name');
 await page.getByRole('combobox',{name:'Filter designs by occasion',exact:true}).selectOption('all');await expect(cards).toHaveCount(60);await expect(page.locator('#wedding-gallery figure[data-selected="true"]')).toHaveAttribute('data-template-id','rangrez');
});
test('selector arrows, keyboard selection and actionable overflow feedback',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/wedding-invitation-maker');await ready(page);
 const strip=page.getByRole('group',{name:'Templates',exact:true});await page.getByRole('button',{name:'Next designs',exact:true}).click();await expect.poll(()=>strip.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
 await strip.getByRole('button').first().focus();await page.keyboard.press('End');await expect(strip.getByRole('button').last()).toBeFocused();await page.keyboard.press('Enter');await ready(page);await expect(strip.getByRole('button').last()).toHaveAttribute('aria-pressed','true');
 const message=page.getByRole('textbox',{name:'Invitation message',exact:true});await message.fill('W'.repeat(240));await page.getByRole('slider',{name:/Text size/}).fill('1.2');await expect(message).toHaveAttribute('aria-invalid','true');await expect(page.getByRole('button',{name:/^Download (PNG|JPG|PDF)$/})).toBeDisabled();
 await page.getByRole('button',{name:'Go to the fields that need attention',exact:true}).click();await expect(message).toBeFocused();await message.fill('Please join us.');await ready(page);await expect(message).not.toHaveAttribute('aria-invalid','true');
});
test('gallery to photos to bilingual PNG, JPG and PDF without losing authored details',async({page})=>{
 const uploads:string[]=[];page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))uploads.push(r.url());});
 await page.setViewportSize({width:390,height:844});await page.goto('/wedding-invitation-maker');await ready(page);
 await page.getByRole('button',{name:'Use Polaroid Save the Date template',exact:true}).click();await ready(page);
 await page.getByRole('textbox',{name:'First name',exact:true}).fill('आर्या · Aarya');await page.getByRole('textbox',{name:'Second name',exact:true}).fill('विवान · Vivaan');
 await page.getByLabel('Couple photo',{exact:true}).setInputFiles('public/wedding/demos/wedding.webp');await ready(page);await page.getByRole('slider',{name:'Couple photo zoom',exact:true}).fill('1.25');await ready(page);
 await page.getByRole('link',{name:'Preview Warm Mosaic',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Use This Design',exact:false}).click();await ready(page);await expect(page.getByRole('textbox',{name:'First name',exact:true})).toHaveValue('आर्या · Aarya');await expect(page.getByRole('slider',{name:'Couple portrait zoom',exact:true})).toHaveValue('1.25');
 for(const format of ['png','jpg','pdf']){await page.getByRole('combobox',{name:'File format',exact:true}).selectOption(format);await ready(page);const[d]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download '+format.toUpperCase(),exact:true}).click()]);const bytes=readFileSync((await d.path())!);if(format==='png')expect([PNG.sync.read(bytes).width,PNG.sync.read(bytes).height]).toEqual([1500,2100]);else if(format==='jpg')expect(bytes.subarray(0,3)).toEqual(Buffer.from([255,216,255]));else{const pdf=await PDFDocument.load(bytes);expect(pdf.getPage(0).getWidth()).toBeCloseTo(360,3);expect(pdf.getPage(0).getHeight()).toBeCloseTo(504,3);}}
 const portrait=page.getByLabel('Couple portrait',{exact:true});await portrait.setInputFiles({name:'invalid.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});await expect(portrait).toHaveAttribute('aria-invalid','true');await page.getByRole('button',{name:'Remove couple portrait',exact:true}).click();await expect(portrait).not.toHaveAttribute('aria-invalid','true');
 await page.getByText('Print sizes & quality',{exact:true}).click();await expect(page.getByTestId('wedding-dimensions')).toBeVisible();expect(uploads).toEqual([]);
});
test('screenshot CTA remains available on existing screenshot pages',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});for(const route of ['/','/tools']){await page.goto(route);await expect(page.locator('header').first().getByRole('button',{name:/Choose screenshots/})).toBeVisible();}
});

for (const [width,height,minHeight] of [[1440,768,500],[1440,1000,680],[1280,720,460]] as const) test(`desktop live preview uses available space at ${width} × ${height}`,async({page})=>{
 await page.setViewportSize({width,height});await page.goto('/wedding-invitation-maker');await ready(page);
 await page.getByRole('textbox',{name:'First name',exact:true}).scrollIntoViewIfNeeded();
 const canvas=await page.getByTestId('wedding-preview').boundingBox(),download=await page.getByRole('button',{name:'Download PNG',exact:true}).boundingBox();
 expect(canvas!.height).toBeGreaterThanOrEqual(minHeight);expect(canvas!.width/canvas!.height).toBeCloseTo(5/7,2);
 expect(download!.x).toBeGreaterThan(canvas!.x+canvas!.width);expect(download!.y).toBeGreaterThanOrEqual(64);expect(download!.y+download!.height).toBeLessThanOrEqual(height);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByText('Print sizes & quality',{exact:true}).click();await page.getByTestId('wedding-dimensions').scrollIntoViewIfNeeded();await expect(page.getByTestId('wedding-dimensions')).toBeInViewport();
});
test('phone preview stays one tap away with compact template browsing and reachable downloads',async({page})=>{
 for(const width of [320,360,390,414]){
  await page.setViewportSize({width,height:844});await page.goto('/wedding-invitation-maker');await ready(page);
  expect((await page.getByRole('group',{name:'Templates',exact:true}).boundingBox())!.height).toBeLessThan(236);
  await page.getByRole('link',{name:'Edit details',exact:true}).click();await page.getByRole('textbox',{name:'First name',exact:true}).fill('आर्या · Aarya');await ready(page);
  await page.getByRole('link',{name:'View preview',exact:true}).click();await expect(page.getByTestId('wedding-preview')).toBeInViewport();
  const canvas=await page.getByTestId('wedding-preview').boundingBox(),download=await page.getByRole('button',{name:'Download PNG',exact:true}).boundingBox();
  expect(canvas!.height).toBeGreaterThanOrEqual(260);expect(download!.y+download!.height-844).toBeLessThan(96);
  await page.getByRole('button',{name:'Download PNG',exact:true}).scrollIntoViewIfNeeded();await expect(page.getByRole('button',{name:'Download PNG',exact:true})).toBeInViewport();
  await expect(page.getByRole('textbox',{name:'First name',exact:true})).toHaveValue('आर्या · Aarya');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});

