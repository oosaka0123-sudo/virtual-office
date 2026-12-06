const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');process.chdir(root);
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||e.name==='node_modules'?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const files=walk('.'),html=files.filter(p=>p.endsWith('index.html')),base='https://oosaka0123-sudo.github.io/virtual-office/';
const failures=[];let links=0,ads=0;
for(const p of html){const s=fs.readFileSync(p,'utf8');const expected=new URL(p.replaceAll('\\','/').replace(/index\.html$/,''),base).href;
const canonical=s.match(/rel="canonical"\s+href="([^"]+)"/)?.[1];if(canonical!==expected)failures.push(p+' canonical '+canonical);
for(const m of s.matchAll(/(?:href|src)="([^"]+)"/g)){const v=m[1];if(/^(?:https?:|mailto:|tel:|data:|#)/.test(v))continue;links++;const target=path.resolve(path.dirname(p),v.split(/[?#]/)[0]);if(!fs.existsSync(target)||(fs.statSync(target).isDirectory()&&!fs.existsSync(path.join(target,'index.html'))))failures.push(p+' missing '+v);}
for(const m of s.matchAll(/<a\b[^>]*href="https:\/\/px\.a8\.net\/[^"]+"[^>]*>/g)){ads++;if(!/rel="[^"]*sponsored/.test(m[0]))failures.push(p+' unsponsored ad');}
if(s.includes('px.a8.net')&&!/\u30a2\u30d5\u30a3\u30ea\u30a8\u30a4\u30c8|\u5e83\u544a|PR/.test(s))failures.push(p+' missing disclosure');
}
const sitemap=fs.readFileSync('sitemap.xml','utf8');for(const p of html){const url=new URL(p.replaceAll('\\','/').replace(/index\.html$/,''),base).href;if(!sitemap.includes('<loc>'+url+'</loc>'))failures.push(p+' missing sitemap');}
for(const p of files.filter(p=>p.endsWith('.json')||p.endsWith('.webmanifest')))try{JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))}catch(e){failures.push(p+' '+e.message)}
assert.match(fs.readFileSync('favicon.svg','utf8'),/<svg\b/);
const result={textContent:''},inputs={};const doc={querySelector:s=>s==='#cResult'?result:inputs[s]||null,querySelectorAll:()=>[]};const context={document:doc,location:{pathname:'/compare/'},matchMedia:()=>({matches:true}),window:{},Intl};vm.runInNewContext(fs.readFileSync('script.js','utf8'),context);
for(const [m,s,p,want] of [[1650,0,500,'\uffe525,800'],[-1,100,2.9,'\uffe5124'],[0,0,0,'\uffe50']]){for(const [k,v] of Object.entries({'#cMonthly':m,'#cSetup':s,'#cPost':p}))inputs[k]={value:String(v)};context.window.calc();assert.equal(result.textContent,want);}
console.log(JSON.stringify({pages:html.length,internalReferences:links,affiliateLinks:ads,calculatorTests:3,failures},null,2));if(failures.length)process.exitCode=1;
