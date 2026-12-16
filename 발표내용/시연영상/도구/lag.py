import json,numpy as np
from PIL import Image
D='검사프레임/'  # 시연영상 폴더에서 실행해요. 영상을 png로 뽑아 이 폴더 아래에 넣어요
TAPS={"연계 추천","결정은 전담복지사","채택","지금 확인하기","입원·사고 처리함","메모 완료","골라서 답해요","지난번 이유와 같은지 확인","다 골랐어요","확인하고 저장","저장"}
def fr(v,t):
    i=int(round(t*15))+1
    try: return np.asarray(Image.open(f'{D}{v}/{i:05d}.png').convert('L'),dtype=float)
    except FileNotFoundError: return None
VID={'v2_s3':{'cg':'v2_s3_cg'},'v2_s4':{'cg':'v2_s4_cg','sw':'v2_s4_sw'},'v2_s5':{'cg':'v2_s5_cg','sw':'v2_s5_sw'},'v2_s6':{'sw':'v2_s6_sw'}}
for s,vm in VID.items():
    e=json.load(open(f'녹화원본/{s}/events.json',encoding='utf-8'))
    runs=[];prev='@'
    for x in e['spots']:
        k=(x.get('label'),x.get('pg'))
        if k!=prev: runs.append([k,x['t'],x['t'],x.get('box')]);prev=k
        else: runs[-1][2]=x['t']; runs[-1][3]=x.get('box') or runs[-1][3]
    for (lab,pg),t0,t1,b in runs:
        if lab not in TAPS or not b: continue
        v=vm[pg]; sc=0.5 if pg=='sw' else 1
        click=t1-0.6
        x0,y0,x1,y1=[int(q*sc) for q in (b['x']-20,b['y']-20,b['x']+b['w']+20,b['y']+b['h']+20)]
        ref=fr(v,click-0.5)[max(0,y0):y1,max(0,x0):x1]
        tv=None;t=click-0.4
        while t<click+2.5:
            im=fr(v,t)
            if im is None: break
            if np.abs(im[max(0,y0):y1,max(0,x0):x1]-ref).mean()>12: tv=t;break
            t+=1/15
        print(f"{s} {pg} {lab:16s} click={click:6.2f}  화면변화 {tv and round(tv,2)}  차이 {tv and round(tv-click,2)}")
