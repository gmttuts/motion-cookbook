#!/usr/bin/env python3
"""Turn the docs previews of Kokonut UI (MIT) into one page per component, for record-kokonut.mjs.

  python3 -I kokonut-harness.py <kokonutui checkout> <empty folder>
  cd <folder> && npm install --ignore-scripts
  npx esbuild main.tsx --preserve-symlinks --bundle --splitting --format=esm --outdir=dist --define:process.env.NODE_ENV='"production"'
  npx tailwindcss -i in.css -o dist/out.css && cp index.html dist/
  cd dist && python3 -m http.server 8795 --bind 127.0.0.1

AI chat parts and components that show stock photos or avatars are skipped.
"""
import re,glob,os,json,sys
K=os.path.abspath(sys.argv[1])+"/"; os.chdir(sys.argv[2]); out=[]
for d in("gen","shim"): os.makedirs(d,exist_ok=True)
for d in("components","hooks","lib"):
    if not os.path.exists(d): os.symlink(K+d,d)
SKIP=re.compile(r"unsplash|dicebear")
for f in sorted(glob.glob(K+"content/docs/*/*.mdx")):
    s=open(f,encoding="utf8").read(); slug=os.path.basename(f)[:-4]; cat=f.split("/")[-2]
    m=re.search(r"<Preview[^>]*?(?<!=)>(.*?)</Preview>",s,re.S)
    if not m or cat=="ai" or slug=="index": continue
    im="\n".join(re.findall(r"^import .*?;$",s,re.M|re.S))
    comps=re.findall(r'@/components/([\w/-]+)"',im)
    if any(os.path.exists(K+f"components/{c}.tsx") and SKIP.search(open(K+f"components/{c}.tsx").read()) for c in comps) or not comps: continue
    if any(not os.path.exists(K+f"components/{c}.tsx") for c in comps): print("missing",slug,comps); continue
    fm=lambda k:(re.search(rf"^{k}: *(.*)$",s,re.M) or [0,""])[1].strip('"')
    open(f"gen/{slug}.tsx","w").write(f'"use client";\nimport * as React from "react";\n{im}\nexport default function P(){{return <>{m[1]}</>}}\n'); out.append({"slug":slug,"cat":cat,"title":fm("title"),"description":fm("description"),"when":fm("when"),"attr":re.search(r"<Preview([^>]*)>",s)[1].strip(),"src":comps})
json.dump(out,open("list.json","w"),indent=1); print(len(out),[(o["slug"],o["attr"]) for o in out if o["attr"].count("=")>1][:30])
open("main.tsx","w").write('import * as React from "react";import {createRoot} from "react-dom/client";\nconst M:any={'+",".join(f'"{o["slug"]}":()=>import("./gen/{o["slug"]}")' for o in out)+'};\nconst q=new URLSearchParams(location.search),c=q.get("c")!;if(q.get("dark"))document.documentElement.classList.add("dark");\nM[c]().then((m:any)=>{createRoot(document.getElementById("root")!).render(<m.default/>);(window as any).ready=1});\n')
SHIM={'image': 'export default function I({src,alt,fill,priority,quality,unoptimized,...p}:any){return <img src={typeof src==="string"?src:src?.src} alt={alt} style={fill?{position:"absolute",inset:0,width:"100%",height:"100%"}:undefined} {...p}/>}\n', 'link': 'export default function L({children,...p}:any){return <a {...p}>{children}</a>}\n', 'nav': 'export const usePathname=()=>"/";export const useRouter=()=>({push(){},replace(){}});export const useSearchParams=()=>new URLSearchParams();\n', 'themes': 'export const useTheme=()=>({theme:"light",resolvedTheme:"light",setTheme(){}});\n'}
for f,s in SHIM.items(): open(f"shim/{f}.tsx","w").write(s)
open('package.json','w').write('{"private":true,"type":"module","dependencies":{"@base-ui/react":"^1.10.0","class-variance-authority":"^0.7.1","clsx":"^2.1.1","lucide-react":"^1.94.0","motion":"^15.0.3","react":"^19.3.1","react-dom":"^19.3.1","tailwind-merge":"^3.7.3","tailwindcss":"^4.3.5","@tailwindcss/cli":"^4.3.5","tw-animate-css":"^1.5.0","three":"^0.188.0","vaul":"^1.1.2","perfect-freehand":"^1.2.3","esbuild":"0.28.1"}}\n')
open('tsconfig.json','w').write('{"compilerOptions":{"jsx":"react-jsx","baseUrl":".","paths":{"@/*":["./*"],"next/image":["./shim/image"],"next/link":["./shim/link"],"next/navigation":["./shim/nav"],"next-themes":["./shim/themes"]},"preserveSymlinks":true}}\n')
open('index.html','w').write('<!doctype html><meta charset=utf8><meta name=viewport content="width=device-width"><link rel=stylesheet href=out.css><div id=root></div><script type=module src="main.js"></script>\n')
css=open(next(p for p in(K+"app/global.css",K+"app/globals.css",K+"styles/globals.css") if os.path.exists(p)),encoding="utf8").read()
css=re.sub(r'^@(import "fumadocs[^;]*|source [^;]*);$',"",css,flags=re.M)
src="".join(f'@source "{K}components/{d}";\n' for d in("kokonutui","ui","mdx/demos"))+'@source "./gen";\n'
i=css.rindex("@import"); i=css.index("\n",i)+1
open("in.css","w").write(css[:i]+src+css[i:]+'html,body{height:100%;margin:0}body{background:var(--color-background,#fff);color:var(--color-foreground,#111)}#root{min-height:100%;display:flex;align-items:center;justify-content:center;font-family:Inter,ui-sans-serif,system-ui}\nbody{background:#fff;color:#0a0a0a}.dark body{background:#0b0b0c;color:#fafafa}\n')
