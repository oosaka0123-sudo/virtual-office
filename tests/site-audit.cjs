const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');process.chdir(root);
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||e.name==='node_modules'?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const files=walk('.'),html=files.filter(p=>p.endsWith('index.html')),base='https://oosaka0123-sudo.github.io/virtual-office/';
const hasDisclosureBeforeAd=s=>{const body=s.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]||'';const firstAd=body.search(/<a\b[^>]*href="https:\/\/px\.a8\.net\//i);if(firstAd<0)return !/https:\/\/px\.a8\.net\//i.test(s);return /<div class="notice">\s*<b>PR[:：]<\/b>[^<]*(?:アフィリエイト広告|広告)[^<]*<\/div>/i.test(body.slice(0,firstAd));};
assert.equal(hasDisclosureBeforeAd('<main><div class="notice"><b>PR：</b>アフィリエイト広告を含みます。</div><a href="https://px.a8.net/test">ad</a></main>'),true);
assert.equal(hasDisclosureBeforeAd('<main>PREMIUM OFFICE<a href="https://px.a8.net/DWPRH6">ad</a></main>'),false);
assert.equal(hasDisclosureBeforeAd('<main><a href="https://px.a8.net/test">ad</a><div class="notice"><b>PR：</b>広告</div></main>'),false);
const failures=[];let links=0,ads=0;
for(const p of html){const s=fs.readFileSync(p,'utf8');const expected=new URL(p.replaceAll('\\','/').replace(/index\.html$/,''),base).href;
const canonical=s.match(/rel="canonical"\s+href="([^"]+)"/)?.[1];if(canonical!==expected)failures.push(p+' canonical '+canonical);
for(const m of s.matchAll(/(?:href|src)="([^"]+)"/g)){const v=m[1];if(/^(?:https?:|mailto:|tel:|data:|#)/.test(v))continue;links++;const target=path.resolve(path.dirname(p),v.split(/[?#]/)[0]);if(!fs.existsSync(target)||(fs.statSync(target).isDirectory()&&!fs.existsSync(path.join(target,'index.html'))))failures.push(p+' missing '+v);}
for(const m of s.matchAll(/<a\b[^>]*href="https:\/\/px\.a8\.net\/[^"]+"[^>]*>/g)){ads++;if(!/rel="[^"]*sponsored/.test(m[0]))failures.push(p+' unsponsored ad');}
if(!hasDisclosureBeforeAd(s))failures.push(p+' missing explicit disclosure before first ad');
}
const sitemap=fs.readFileSync('sitemap.xml','utf8');for(const p of html){const url=new URL(p.replaceAll('\\','/').replace(/index\.html$/,''),base).href;if(!sitemap.includes('<loc>'+url+'</loc>'))failures.push(p+' missing sitemap');}
for(const p of files.filter(p=>p.endsWith('.json')||p.endsWith('.webmanifest')))try{JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))}catch(e){failures.push(p+' '+e.message)}
assert.match(fs.readFileSync('favicon.svg','utf8'),/<svg\b/);
const result={textContent:''},inputs={};const doc={querySelector:s=>s==='#cResult'?result:inputs[s]||null,querySelectorAll:()=>[]};const context={document:doc,location:{pathname:'/compare/'},matchMedia:()=>({matches:true}),window:{},Intl};vm.runInNewContext(fs.readFileSync('script.js','utf8'),context);
for(const [m,s,p,want] of [[1650,0,500,'\uffe525,800'],[-1,100,2.9,'\uffe5124'],[0,0,0,'\uffe50']]){for(const [k,v] of Object.entries({'#cMonthly':m,'#cSetup':s,'#cPost':p}))inputs[k]={value:String(v)};context.window.calc();assert.equal(result.textContent,want);}
console.log(JSON.stringify({pages:html.length,internalReferences:links,affiliateLinks:ads,calculatorTests:3,failures},null,2));if(failures.length)process.exitCode=1;

const operators=JSON.parse(fs.readFileSync('data/operators.json','utf8'));
const comparison=fs.readFileSync('compare/index.html','utf8');
const dmm=operators.find(o=>o.name.startsWith('DMM'));
assert.equal(dmm.reg,2530);
assert.match(comparison,/<th scope="row">DMM[^<]*<\/th><td>660円（登記不可）<\/td><td><b>2,530円〜<\/b>/);
assert.ok(dmm.note.includes('法人登記不可'));
