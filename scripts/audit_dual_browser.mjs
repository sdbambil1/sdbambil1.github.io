import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join,resolve } from "node:path";
import { createRequire } from "node:module";
const req=createRequire(new URL("../prototype/package.json",import.meta.url));
const {chromium}=req("playwright");
const axe=readFileSync(req.resolve("axe-core/axe.min.js"),"utf8");
const root=resolve(process.argv[2]);const kind=process.argv[3];const screenshots=resolve("redesign-audit",kind);
mkdirSync(screenshots,{recursive:true});
const routes=["index.html","research.html","software.html","academic.html","professional-cv.html","conferences.html","cv.html","stories.html","bambaganaci.html","projects.html","contact.html",...readdirSync(join(root,"stories")).filter(x=>x.endsWith(".html")).map(x=>"stories/"+x)];
if(routes.filter(p=>p.startsWith("stories/")).length!==19)throw Error("Unexpected story inventory");
const prefix=(process.argv[4]||"").replace(/\/$/,"");
if(prefix && prefix!=="/astro")throw Error("Unexpected preview prefix");
const origin="http://127.0.0.1:8765"+prefix;
const servedRoot=prefix?resolve(root,".."):root;
const server=spawn("python3",["-m","http.server","8765","--bind","127.0.0.1","--directory",servedRoot],{stdio:"ignore"});
let browser;const failures=[];
try{
  let ready=false;for(let i=0;i<40;i++){try{if((await fetch(origin+"/index.html")).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}if(!ready)throw Error("Preview unavailable");
  browser=await chromium.launch({headless:true});
  for(const width of [320,375,768,1280]){
    const ctx=await browser.newContext({viewport:{width,height:900},bypassCSP:true});
    const page=await ctx.newPage();
    for(const route of routes){
      const response=await page.goto(origin+"/"+route,{waitUntil:"domcontentloaded"});
      if(response?.status()!==200){failures.push(route+" HTTP "+response?.status());continue;}
      await page.evaluate(()=>document.fonts.ready);
      if(route==="index.html"){
        const bio=page.locator(".home-biography"), contact=page.locator(".home-contact");
        if(await bio.count()!==1||await contact.count()!==1)failures.push("Homepage section missing");
        else{
          const a=await bio.boundingBox(),b=await contact.boundingBox();
          if(!a||!b||(width>760?b.x<=a.x:b.y<a.y+a.height-2))failures.push(width+" homepage column arrangement incorrect");
        }
      }
      if(route==="bambaganaci.html"){
        const query=page.locator("#method-query"),rows=page.locator("[data-method-row]");
        if(await rows.count()!==40)failures.push("Released method inventory mismatch");
        await query.fill("ols_coef_ci");
        if(await rows.filter({visible:true}).count()!==1)failures.push("Method search failed");
        await query.fill("zz-no-method");
        if(await rows.filter({visible:true}).count()!==0)failures.push("Empty method search failed");
        await query.fill("");
        if(await rows.filter({visible:true}).count()!==40)failures.push("Method search reset failed");
      }
      if(route==="stories.html"){
        const navTop=await page.getByRole("navigation",{name:"Main navigation"}).evaluate(el=>el.getBoundingClientRect().top);
        if(navTop>300)failures.push(width+"px archive: navigation pushed down to "+navTop);
      }
      if(kind==="quarto" && await page.locator(".nav-footer:visible").count())failures.push(route+" duplicate Quarto footer");
      const overflow=await page.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-innerWidth);
      if(overflow>2)failures.push(width+"px "+route+" overflow "+overflow);
      if([375,1280].includes(width)){
        for(const theme of ["light","dark"]){
          const ctl=kind==="astro"?'button[data-theme="'+theme+'"]':'button[data-mode="'+theme+'"]';
          const button=page.locator(ctl).first();
          if(!await button.count()){failures.push(route+" missing theme control");continue;}
          await button.click();
          const visual=await page.evaluate(()=>({paper:getComputedStyle(document.documentElement).getPropertyValue("--paper").trim().toLowerCase(),ink:getComputedStyle(document.documentElement).getPropertyValue("--ink").trim().toLowerCase(),link:getComputedStyle(document.documentElement).getPropertyValue("--link").trim().toLowerCase(),font:getComputedStyle(document.body).fontFamily}));
          const expected=theme==="dark"?["#101b2b","#e7eef7","#9bc7f2"]:["#ffffff","#202b38","#174d82"];
          if([visual.paper,visual.ink,visual.link].some((v,i)=>v!==expected[i])||!/^["']?Menlo\b/i.test(visual.font))failures.push(route+" original visual identity mismatch: "+JSON.stringify(visual));
          if(await button.getAttribute("aria-pressed")!=="true")failures.push(route+" theme toggle failed");
          await page.addScriptTag({content:axe});
          const violations=await page.evaluate(async()=> (await window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.filter(v=>["serious","critical"].includes(v.impact)).map(v=>v.id+": "+v.nodes.map(n=>n.target.join(" ")).join("; ")));
          for(const v of violations)failures.push(width+" "+theme+" "+route+" "+v);
          if(["index.html","research.html","software.html","stories.html",routes.find(r=>r.startsWith("stories/"))].includes(route))await page.screenshot({path:join(screenshots,width+"-"+theme+"-"+route.replaceAll("/","-")+".png"),fullPage:true});
        }
      }
    }
    await page.goto(origin+"/index.html#software");
    await page.waitForURL("**/software.html",{timeout:5000}).catch(()=>failures.push("Legacy #software route failed"));
    await page.goto(origin+"/index.html");
    const researchLink=page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Research",exact:true});
    const destination=await researchLink.getAttribute("href");
    const target=await researchLink.getAttribute("target");
    await researchLink.click();
    await page.waitForURL(url=>url.pathname===prefix+"/research.html",{timeout:5000}).catch(()=>failures.push("Direct research navigation failed: href="+destination+" target="+target+" actual="+page.url()+" tabs="+ctx.pages().map(p=>p.url()).join(",")));
    await ctx.close();
  }
  if(failures.length){console.error(failures.join("\n"));process.exitCode=1;}else console.log("PASS: responsive layout, theme controls, legacy navigation and serious/critical axe checks.");
}finally{if(browser)await browser.close();server.kill();}
