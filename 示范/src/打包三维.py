"""把 三维代码和三位主将的 GLB 打成 示范/heroes.js（代码加三渲二主将）和 heroes-real.js（写实主将，切换时才加载）。需要 node 的 three 和 esbuild:
npm i three@0.170.0 esbuild && NODE_PATH=<node_modules> python3 打包三维.py"""
import os,gzip,base64,subprocess,pathlib
here=pathlib.Path(__file__).parent;nm=os.environ['NODE_PATH']
js=subprocess.run([nm+'/.bin/esbuild',str(here/'战场主将.js'),'--bundle','--minify','--format=iife','--legal-comments=inline','--charset=utf8'],env={**os.environ},capture_output=True,text=True,check=True).stdout
def pack(names):return ','.join(f'"{n}":"{base64.b64encode(gzip.compress((here.parent/"模型"/(n+".glb")).read_bytes(),9,mtime=0)).decode()}"' for n in names)
for f,names,code in(('heroes.js',('动漫赤羽','动漫星轨','动漫白狮'),js),('heroes-real.js',('剑姬','术师','白狮'),'')):
    p=here.parent/f;p.write_text('window.ARC_MODELS=Object.assign(window.ARC_MODELS||{},{'+pack(names)+'});\n'+code);print(f,round(p.stat().st_size/1e6,2),'MB')
