import {chromium} from 'playwright';import {expect} from '@playwright/test';import sharp from 'sharp';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {createHash} from 'node:crypto';
const templates=JSON.parse(readFileSync('docs/wedding-studio/modern-six/catalog.json','utf8'));
const root='public/wedding/previews/';mkdirSync(root,{recursive:true});const manifest=[];
const browser=await chromium.launch();try{
 const page=await browser.newPage({baseURL:process.env.E2E_BASE_URL??'http://localhost:3217'});await page.addInitScript(()=>localStorage.setItem('shotexa.analytics-consent.v1','rejected'));await page.goto('/wedding-invitation-maker');
 const ready=()=>expect(page.getByRole('button',{name:/^Download (PNG|JPG|PDF)$/})).toBeEnabled({timeout:30000});
 for(const t of templates){
  await page.getByLabel('Occasion',{exact:true}).selectOption(t.occasion);await page.locator('#wedding-editor').getByRole('button',{name:new RegExp(t.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))}).click();await ready();
  await page.getByRole('combobox',{name:'Print size',exact:true}).selectOption('invitation');await page.getByRole('button',{name:'Use English sample wording',exact:true}).click();await ready();
  let sample='No photograph';
  if(t.modern){
   await page.getByRole('button',{name:'Use optional demo photos',exact:true}).click();await ready();sample='Optional generated demo photographs';
   const file=(label,path)=>page.getByLabel(label,{exact:true}).setInputFiles(path);
   const crop=async(label,zoom,x,y)=>{for(const [name,value] of [['zoom',zoom],['horizontal position',x],['vertical position',y]])await page.getByRole('slider',{name:label+' '+name,exact:true}).fill(String(value));await ready();};
   if(t.id==='colourful-mehndi'){await file('Celebration photo','public/wedding/demos/haldi.webp');await ready();sample='Optional generated celebration photo';}
   if(t.id==='we-do-wedding'){await file('Wedding photo','public/wedding/demos/detail.webp');await ready();await crop('Wedding photo',1,50,45);sample='Optional generated wedding detail photo';}
   if(t.id==='rose-vows'){await crop('Wedding portrait',1.15,80,15);sample='Optional generated portrait, closer crop';}
   if(t.id==='warm-mosaic'){await crop('Couple portrait',1.45,0,0);sample='Optional generated groom portrait and independent hands detail';}
   if(t.id==='polaroid-save-the-date'){await crop('Couple photo',1.1,45,5);sample='Optional generated couple and detail in angled frames';}
   if(t.id==='editorial-triptych')sample='Optional generated bride portrait, couple and detail';
  }
  await page.getByRole('combobox',{name:'File format',exact:true}).selectOption('png');await ready();
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download PNG',exact:true}).click()]);
  const input=readFileSync(await download.path());let output;for(const quality of [88,84,80,76,72]){output=await sharp(input).resize(800,1120).webp({quality}).toBuffer();if(output.length<250000)break;}writeFileSync(root+t.id+'.webp',output);
  manifest.push({id:t.id,source:'Actual PNG from shared editor renderer',sample,width:800,height:1120,bytes:output.length,sha256:createHash('sha256').update(output).digest('hex')});console.log(t.id+' '+output.length);
 }
}finally{await browser.close();}
writeFileSync('docs/wedding-studio/ui-review/preview-assets.json',JSON.stringify(manifest,null,2)+'\n');
