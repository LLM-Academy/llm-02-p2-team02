import json,sys,numpy as np
from PIL import Image
D='검사프레임/'  # 시연영상 폴더에서 실행해요. 영상을 png로 뽑아 이 폴더 아래에 넣어요
t=json.load(open('src/v2/timeline.json',encoding='utf-8'))
cache={}
def frame(v,r):
    i=max(1,int(round(r*15))+1)
    k=(v,i)
    if k not in cache:
        try: cache[k]=np.asarray(Image.open(f'{D}{v}/{i:05d}.png').convert('L'),dtype=float)
        except FileNotFoundError: cache[k]=None
    return cache[k]
def recAt(sc,tt):
    L=sc['lines'];i=0
    for j,l in enumerate(L):
        if tt>=l['slot']: i=j
    l=L[i]; return l['seg'][0]+(tt-l['slot'])*l['rate']
for sc in t['scenes']:
    sp=sc.get('spots')
    if not sp: continue
    vids={}
    for key in ('video','video2'):
        if key in sc: v=sc[key].split('/')[-1][:-4]; vids[v[-2:]]=v
    for pg,v in vids.items():
        s=0.5 if pg=='sw' else 1.0
        runs={}
        for f in range(sc['frames']):
            r=recAt(sc,f/30); k=-1
            for j,x in enumerate(sp):
                if x['t']<=r: k=j
                else: break
            if k<0 or not sp[k]['box'] or sp[k].get('pg')!=pg: continue
            b=sp[k]['box']; lab=sp[k]['label']
            x0,y0=int(b['x']*s),int(max(0,b['y'])*s); x1,y1=int((b['x']+b['w'])*s),int((b['y']+b['h'])*s)
            im=frame(v,r)
            if im is None: continue
            reg=im[y0:y1,x0:x1]
            if reg.size==0: continue
            runs.setdefault(lab,[]).append((f,r,reg))
        for lab,L in runs.items():
            # 기준: 박스가 켜진 동안의 가운데 화면
            A=L[min(len(L)-1,3)][2]; Z=L[-1][2]
            bad=[]
            for f,r,reg in L:
                if reg.shape!=A.shape or reg.shape!=Z.shape: continue
                m=min(np.abs(reg-A).mean(),np.abs(reg-Z).mean()); m2=max(np.abs(reg-A).mean(),np.abs(reg-Z).mean()); sd=reg.std()
                if m2>15 or sd<5: bad.append((f,round(r,2),round(m2),round(sd)))
            st='OK' if not bad else f'의심 {len(bad)}프레임 {bad[:3]}…{bad[-1:]}'
            print(f"{sc['id']:10s} {pg} {lab:22s} 장면{L[0][0]/30:5.1f}~{L[-1][0]/30:5.1f}s ({len(L)}프레임) {st}")
