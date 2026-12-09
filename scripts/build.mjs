import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read=(p)=>fs.readFile(path.join(root,p),'utf8');
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const header=await read('templates/header.html'),footer=await read('templates/footer.html');
const dist=path.join(root,'dist');await fs.rm(dist,{recursive:true,force:true});await fs.mkdir(dist,{recursive:true});
await fs.cp(path.join(root,'assets'),path.join(dist,'assets'),{recursive:true});
async function output(file,html){const dest=path.join(dist,file);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,html);}
const wrap=(title,body)=>header.replace('{{TITLE}}',escape(title))+body+footer.replace('{{YEAR}}',new Date().getUTCFullYear());
const load=async(type)=>{const items=JSON.parse(await read('content/'+type+'.json'));if(!Array.isArray(items))throw Error('Content must be an array');const seen=new Set();return items.map(i=>{if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(i.slug)||seen.has(i.slug)||!i.title||!Array.isArray(i.paragraphs)||i.paragraphs.some(p=>typeof p!=='string'))throw Error('Invalid or duplicate content entry: '+i.slug);seen.add(i.slug);return {...i,type};});};
const campaigns=await load('campaigns'),stories=await load('stories');
const link=i=>`/${i.type}/${i.slug}/`;
const cards=items=>`<div class="card-grid">${items.map(i=>`<article class="feature-card"><a href="${link(i)}"><div class="card-body"><span class="card-kicker">${escape(i.date||'SoulSpring')}</span><h3>${escape(i.title)}</h3><p>${escape(i.summary||'')}</p><span class="text-link">Read more ↗</span></div></a></article>`).join('')}</div>`;
const pages=[['front-page','Home','',campaigns.slice(0,3)],['about','About','about/'],['initiatives','Initiatives','initiatives/',campaigns],['impact','Impact','impact/',stories.slice(0,3)],['journal','Journal','journal/',stories],['join-us','Join us','join-us/'],['contact','Contact','contact/']];
for(const [name,title,route,items=[]] of pages){let html=await read(`templates/${name}.html`);html=html.replace(/\{\{COLLECTION\}\}([\s\S]*?)\{\{END_COLLECTION\}\}/g,(_,fallback)=>items.length?cards(items):fallback);await output(route+'index.html',wrap(title,html));}
for(const i of [...campaigns,...stories]) await output(link(i).slice(1)+'index.html',wrap(i.title,`<main id="main-content"><section class="page-hero"><div class="container"><span class="eyebrow">${escape(i.date||'SoulSpring')}</span><h1>${escape(i.title)}</h1><p class="lead">${escape(i.summary||'')}</p></div></section><section class="page-content"><div class="container prose">${i.paragraphs.map(p=>`<p>${escape(p)}</p>`).join('')}</div></section></main>`));
await output('404.html',wrap('Page not found','<main id="main-content"><section class="page-hero"><div class="container"><h1>Page not found</h1><p><a class="button" href="/">Return home ↗</a></p></div></section></main>'));
await output('_headers',`/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n`);
console.log(`Built ${pages.length} public pages, ${campaigns.length+stories.length} content entries and a 404 page.`);
