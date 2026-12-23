// Render HyperFrames catalog templates from their own source, for prompt-library/media/hyperframes-templates/.
//   cd <checkout of heygen-com/hyperframes, saved as src/> && node hyperframes-templates.mjs <out> <workers> <names...>
// Each template is mounted alone on a plain page, rendered in draft quality and scaled down without sound.
import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync,rmSync} from "node:fs";import {join,dirname} from "node:path";import {spawn} from "node:child_process";
const [out,wk,...names]=process.argv.slice(2),W=join(process.cwd(),"work");mkdirSync(out,{recursive:true});
const ENV={...process.env,HYPERFRAMES_NO_TELEMETRY:"1",HYPERFRAMES_NO_UPDATE_CHECK:"1",HYPERFRAMES_NO_WARM_CHECK:"1"};
const run=(c,a,o={})=>new Promise(r=>{const p=spawn(c,a,{env:ENV,...o});let s="";p.stdout?.on("data",d=>s+=d);p.stderr?.on("data",d=>s+=d);const t=setTimeout(()=>p.kill("SIGKILL"),420000);p.on("close",x=>{clearTimeout(t);r([x,s])})});
async function one(n){try{await one_(n)}catch(e){console.log('FAIL',n,String(e.message).slice(0,160))}}
async function one_(n){const d=join(process.cwd(),"src/registry/blocks",n),j=JSON.parse(readFileSync(join(d,"registry-item.json"))),{width:w,height:h}=j.dimensions,P=join(W,n);mkdirSync(P,{recursive:true});
 for(const f of j.files){const t=join(P,f.target);mkdirSync(dirname(t),{recursive:true});cpSync(join(d,f.path),t)}
 const comp=j.files.find(f=>f.type==="hyperframes:composition").target;
 // These two samples show their own file name as the title: give them real words. The race counts subscribers, so no dollar sign.
 const T={"yt-logo-intro":['title: "yt-logo-intro"','title: "Weekend Build"'],"yt-prism-title":['title: "yt-prism"','title: "New Episode"'],"bar-chart-race":['"label":"Value prefix","default":"$"','"label":"Value prefix","default":""']}[n];
 if(T){const f=join(P,comp),h0=readFileSync(f,"utf8");if(!h0.includes(T[0]))throw new Error("title not found");writeFileSync(f,h0.replace(T[0],T[1]))}
 const bg=/^mk-(progress|specs)/.test(n)?"#f3f1ea":/^lt-|lower-third|yt-(prism|comment)/.test(n)?"linear-gradient(135deg,#3b4252,#1f2430)":"#0b0d10";
 writeFileSync(join(P,"hyperframes.json"),JSON.stringify({$schema:"https://hyperframes.heygen.com/schema/hyperframes.json",paths:{blocks:"compositions",components:"compositions/components",assets:"assets"}}));
 writeFileSync(join(P,"index.html"),`<!doctype html><html lang="en"><head><meta charset="UTF-8"><script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#000}#root{position:relative;width:${w}px;height:${h}px;background:${bg}}</style></head><body><div id="root" data-composition-id="main" data-start="0" data-duration="${j.duration}" data-width="${w}" data-height="${h}"><div id="h" class="clip" data-composition-id="${n}" data-composition-src="${comp}" data-start="0" data-duration="${j.duration}" data-track-index="1" data-width="${w}" data-height="${h}" style="position:absolute;inset:0"></div></div><script>window.__timelines=window.__timelines||{};window.__timelines["main"]=gsap.timeline({paused:true});</script></body></html>`);
 const t0=Date.now(),mp=join(P,"r.mp4");const [c,s]=await run("npx",["--yes","hyperframes@0.10.49","render",".","-o",mp,"--quality","draft"],{cwd:P});
 if(c||!existsSync(mp)){console.log("FAIL",n,s.slice(-400).replace(/\s+/g," "));return}
 const wide=w>=h,sc=wide?(w===h?"640:640":"854:480"):(h/w>1.5?"432:768":"512:640");
 await run("ffmpeg",["-v","error","-y","-i",mp,"-an","-vf",`scale=${sc}:flags=lanczos,fps=30`,"-c:v","libx264","-preset","slow","-crf","28","-maxrate","700k","-bufsize","1400k","-pix_fmt","yuv420p","-movflags","+faststart",join(out,n+".mp4")]);
 console.log("ok",n,Math.round((Date.now()-t0)/1000)+"s")}
const q=[...names];await Promise.all(Array.from({length:+wk},async()=>{while(q.length)await one(q.shift())}));
