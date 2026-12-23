# упаковка рендеров из out/ в картинки сайта
import numpy as np,os,sys
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageFilter
D='../'; O='out/'; BG=np.array([5,5,6],np.float32)
def save(i,f,q=80,**k): i.save(D+f,quality=q,method=6,**k); print(f,i.size,os.path.getsize(D+f)//1024,'КБ')
def has(n,px): return os.path.exists(O+n) and Image.open(O+n).width>=px
for n in 'pizza fries fish chips toast beer grape jager cola'.split():
    px=1100 if n in('pizza','fries','fish') else 640
    if has(n+'.png',px): save(Image.open(O+n+'.png').convert('RGB'),f'food/{n}.webp',82)
if has('coin.png',960): i=Image.open(O+'coin.png').convert('RGBA'); i=i.crop(i.getchannel('A').getbbox()); s=max(i.size); q=Image.new('RGBA',(s+8,s+8)); q.paste(i,((s+8-i.width)//2,(s+8-i.height)//2)); save(q.resize((900,900),3),'bodies/coin.webp',84,alpha_quality=90)
if has('rope.png',1400):
    i=Image.open(O+'rope.png').convert('RGBA'); a=np.asarray(i,np.float32); H,W=a.shape[:2]; ys=np.where(a[...,3].max(1)>40)[0]; base=ys.max()-10; top=ys.min()
    a[...,:3]*=a[...,3:]/255; R=np.stack([gaussian_filter(a[...,k][::-1],3) for k in range(4)],-1)  # отражение в чёрном глянце
    out=np.zeros((base-top+330,W,4),np.float32); h=out.shape[0]; b=base-top
    src=a[top:]; rr=R[H-1-base:][:h-b]; f=np.linspace(.34,0,len(rr))[:,None,None]; out[b:b+len(rr)]=rr*f; s=src[:h]; al=s[...,3:]/255; out[:len(s)]=s+out[:len(s)]*(1-al)
    x=np.linspace(0,1,W); m=np.clip(np.minimum(x,1-x)/.10,0,1); m=(m*m*(3-2*m))[None,:,None]; rgb=BG+(out[...,:3]*(1-BG/255))*m; j=Image.fromarray((rgb+.5).clip(0,255).astype(np.uint8)); save(j,'bodies/rope.webp',80)
if has('silk.png',1500): x=np.asarray(Image.open(O+'silk.png').convert('RGB').resize((1400,1400),3),np.float32)/255; x=1-np.exp(-(x*1.9)**.92*1.15); save(Image.fromarray(((BG/255+x*(1-BG/255))*255).clip(0,255).astype(np.uint8)),'bodies/silk.webp',76)
