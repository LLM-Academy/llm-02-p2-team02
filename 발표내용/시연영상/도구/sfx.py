# 서비스 소개 효과음 (직접 만든 소리). 0초 = 장면 첫 프레임
import numpy as np, wave, sys
R=44100; out=np.zeros(int(R*3.6))
def put(sec,x,vol):
    i=int(sec*R); out[i:i+len(x)]+=x*vol
def env(n,a,d):
    t=np.arange(n)/R; return np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)
def tone(freq,amps=(1,.28,.08)):
    ph=2*np.pi*np.cumsum(freq)/R; return sum(a*np.sin((k+1)*ph) for k,a in enumerate(amps))
fade=lambda x:(x.__setitem__(slice(-800,None),x[-800:]*np.linspace(1,0,800)),x)[1]
# 1) 뽀용: 0~0.43초에 올라오며 음이 높아지고, 멈추면 말랑하게 흔들려요
n=int(R*1.0); t=np.arange(n)/R; up=np.clip(t/.40,0,1)
f=190*(2.6**(up**1.6)); w=np.clip(t-.40,0,None); f=f*(1+.16*np.exp(-w/.18)*np.sin(2*np.pi*8.5*w)*(t>.40))
put(.03,fade(tone(f)*np.minimum(1,t/.05)*np.where(t<.42,.35+.65*up,np.exp(-w/.17))),.30)
# 2) 쏙: 1.0~1.4초에 작아지며 휴대폰 속으로
n=int(R*.36); t=np.arange(n)/R; put(1.04,fade(tone(760*(.42**np.clip(t/.28,0,1)))*env(n,.02,.16)),.20)
n=int(R*.12); t=np.arange(n)/R; put(1.36,fade(tone(420+900*t/.12,(1,.15))*env(n,.004,.035)),.26)
# 3) 딩동: 인사 화면이 나올 때 맑은 세 음
for s,fr in ((1.50,783.99),(1.62,987.77),(1.74,1174.66)):
    n=int(R*1.3); put(s,fade(tone(np.full(n,fr),(1,.0,.12,.05))*env(n,.006,.34)),.13)
out=np.tanh(out)*0.6; print('최대',round(abs(out).max(),2))
for a in np.arange(0,3.6,.3): x=out[int(a*R):int((a+.3)*R)]; print(f'{a:.1f}초 {20*np.log10(np.sqrt((x**2).mean())+1e-6):.0f}dB',end=' | ')
w=wave.open(sys.argv[1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
