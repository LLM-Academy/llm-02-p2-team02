import sys,glob,os
from PIL import Image,ImageDraw
d,out,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]); L=sorted(glob.glob(d+'/*/*.jpg')); w,h=640,360
c=Image.new('RGB',(w*cols,(h+18)*((len(L)+cols-1)//cols)),'#222'); g=ImageDraw.Draw(c)
for n,p in enumerate(L):
    x,y=n%cols*w,n//cols*(h+18); g.text((x+4,y+3),os.path.basename(os.path.dirname(p))+' '+os.path.basename(p)[:-4],fill='white'); c.paste(Image.open(p).resize((w,h)),(x,y+18))
c.save(out,quality=86); print(c.size)
