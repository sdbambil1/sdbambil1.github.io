import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const project = fileURLToPath(new URL("../../", import.meta.url));
const canonical = join(project, "..");
const out = join(project, "src", "generated");
const publicDir = join(project, "public");
const paths = ["index","research","software","academic","professional-cv","conferences","cv","stories","projects","contact","bambaganaci","404"];
const storyFiles = readdirSync(join(canonical, "stories")).filter(s=>s.endsWith(".qmd")).sort();
if(storyFiles.length!==19) throw new Error("Expected 19 canonical story sources");
paths.push(...storyFiles.map(s=>"stories/"+s.slice(0,-4)));
mkdirSync(out,{recursive:true});
rmSync(publicDir,{recursive:true,force:true});
mkdirSync(publicDir,{recursive:true});

function pandoc(args, input) {
  return execFileSync("quarto", ["pandoc", ...args], {input,encoding:"utf8",maxBuffer:32*1024*1024});
}
function inlineText(v) {
  if(!v) return "";
  if(typeof v==="string") return v;
  if(Array.isArray(v)) return v.map(inlineText).join("");
  if(v.t==="Space"||v.t==="SoftBreak"||v.t==="LineBreak")return " ";
  if(v.t==="Str"||v.t==="MetaString")return v.c;
  return inlineText(v.c);
}
function metaValue(v) {
  return v?.t==="MetaList" ? v.c.map(metaValue) : inlineText(v);
}
const pages = paths.map(slug=>{
  const raw=readFileSync(join(canonical,slug+".qmd"),"utf8");
  const ast=JSON.parse(pandoc(["-f","markdown+markdown_in_html_blocks-auto_identifiers","-t","json"],raw));
  const meta=Object.fromEntries(Object.entries(ast.meta).map(([k,v])=>[k,metaValue(v)]));
  ast.meta={};
  const html=pandoc(["-f","json","-t","html5","--mathml","--wrap=none"],JSON.stringify(ast))
    .replace(/href="([^":]+)\.qmd(?=[#"])/g,'href="$1.html');
  if(!meta.title||!meta.description) throw new Error("Missing metadata: "+slug);
  if(/shiftadapt/i.test(html+" "+meta.title+" "+meta.description)) throw new Error("Excluded software: "+slug);
  return {slug,title:meta.title,description:meta.description,date:meta.date||"",categories:meta.categories||[],image:meta.image||"",alt:meta["image-alt"]||"",html};
});
const stories=pages.filter(p=>p.slug.startsWith("stories/")).sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
for(const story of stories) {
  if(!story.date.match(/^\d{4}-\d{2}-\d{2}$/)) throw new Error("Unexpected story date: "+story.slug+" "+story.date);
}
for(const path of ["assets/fonts","assets/story-covers","assets/favicon.svg","assets/silas-bambil-portrait.jpeg","files/Silas_Bambil_PhD_CV.pdf","files/Silas_Bambil_Professional_CV.pdf"]){
  const dest=join(publicDir,path);mkdirSync(join(dest,".."),{recursive:true});cpSync(join(canonical,path),dest,{recursive:true,filter:p=>!p.endsWith(".md")});
}
const xml=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const origin="https://sdbambil1.github.io";
const rss='<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Silas Bambil — Stories</title><link>'+origin+'/stories.html</link><description>Personal essays and reflections.</description>'+stories.map(s=>'<item><title>'+xml(s.title)+'</title><link>'+origin+'/'+s.slug+'.html</link><guid>'+origin+'/'+s.slug+'.html</guid><description>'+xml(s.description)+'</description><pubDate>'+new Date(s.date+"T00:00:00Z").toUTCString()+'</pubDate></item>').join("")+'</channel></rss>';
writeFileSync(join(publicDir,"stories.xml"),rss);
writeFileSync(join(publicDir,"robots.txt"),"User-agent: *\nDisallow: /\n");
writeFileSync(join(publicDir,".nojekyll"),"");
writeFileSync(join(out,"content.json"),JSON.stringify({pages,stories},null,2)+"\n");
console.log("Prepared "+pages.length+" pages, including "+stories.length+" stories, from canonical Quarto content.");
