# готовит слои блюд: <id>-bg.webp (фон без предмета) и <id>.webp (вырезанный предмет с запасом сверху)
import numpy as np,sys,os
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as DT, binary_erosion as BE
O='/home/user/Region/birthday/food/'; os.makedirs(O,exist_ok=True); TOP=.24; SIDE=.12   # запас над окном, доля высоты окна
#  id: файл, ширина окна, высота, высота предмета (доля окна), низ предмета (доля), сдвиг x, яркость/гамма предмета, свет фона
D={'pizza':('pz.jpg',1080,720,1.13,1.03,0,.98,1.06,None),
'fries':('fr.jpg',1080,720,.98,.93,-.04,1.12,.92,None),
'fish':('fish.png',1080,720,.99,.93,0,1.22,.84,None),
'chips':('ch2.jpg',760,760,1.02,.95,0,1.08,.95,None),
'toast':('gr.png',760,760,.80,.92,0,1.35,.85,(0,.665)),
'beer':('be.jpg',560,820,1.02,.95,.075,1.1,.92,(.335,1)),
'grape':('gf.png',560,820,1.06,.95,-.02,1.05,.96,(.18,.615)),
'jager':('cj.jpg',560,820,1.05,.95,0,1.12,.86,None),
'cola':('co3.jpg',560,820,1.03,.95,0,1.35,.80,None)}
def blur(a,s): return np.stack([G(a[...,i],s) for i in range(a.shape[-1])],-1)
for n in (sys.argv[1:] or D):
    f,W,H,h,base,dx,gain,gam,xr=D[n]; P='src/'+f
    if not os.path.exists(P): print(n,'нет фото'); continue
    im=np.asarray(Image.open(P).convert('RGB'),np.float32)/255; a=np.asarray(Image.open(P.rsplit('.',1)[0]+'_a.png').convert('L'),np.float32)/255; w0=a.shape[1]
    b=a.copy()
    if xr: b[:,:int(xr[0]*w0)]=0; b[:,int(xr[1]*w0):]=0
    if n=='chips':
        z=lambda x,f=0: np.asarray(Image.fromarray((x*255).astype(np.uint8)).rotate(33,Image.BICUBIC,expand=True,fillcolor=f),np.float32)/255
        im,a,b=z(im,(0,0,0)),z(a),z(b)
    if n=='cola':
        l=im@np.array([.3,.59,.11],np.float32); t=np.clip((im[...,2]-im[...,0]*.9)*14,0,1)[...,None]; im=im*(1-t)+np.clip(l[...,None]*np.array([2.3,.95,.5],np.float32),0,1)*t; im=np.clip(im-np.array([0,0,.05])*np.clip(im[...,2:3]*3,0,1),0,1).astype(np.float32)
    if n=='pizza':
        t=np.clip((im[...,2]-im[...,0]*.85)*8,0,1)[...,None]; l=(im@np.array([.3,.59,.11],np.float32))[...,None]; im=(im*(1-t)+l*np.array([.62,.36,.22],np.float32)*t).astype(np.float32)
    ys,xs=np.where(b>.5); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); 
    k=h*H/(y1-y0); 
    cap={'beer':1.13,'chips':1.10,'toast':1.10,'fries':1.0,'fish':1.09,'grape':1.17}.get(n,.98); k=min(k,W*cap/(x1-x0))
    T=int(TOP*H); cx=(x0+x1)/2; 
    # обратное отображение: пиксель холста -> пиксель снимка
    M0=int(SIDE*W); A=(1/k,0,cx-(M0+W/2+dx*W)/k,0,1/k,y1-(T+base*H)/k); sz=(W+2*M0,H+T)
    def warp(x,fill=0): 
        i=Image.fromarray((x*255+.5).clip(0,255).astype(np.uint8)); s=max(1,1/k)
        if s>1.3: i=i.resize((round(i.width/s),round(i.height/s)),3); M=(A[0]/s,0,A[2]/s,0,A[4]/s,A[5]/s)
        else: M=A
        return np.asarray(i.transform(sz,Image.AFFINE,M,Image.BICUBIC,fillcolor=fill),np.float32)/255
    I=warp(im); al=warp(b); full=warp(a); ins=warp(np.ones_like(a)); ins=(ins>.99)
    ed=BE(ins,iterations=3)
    # фон: известное = снимок минус предмет, остальное дорисовываем размытием
    known=(ed&(G(full,3)<.02)).astype(np.float32); bg=np.zeros_like(I); wt=np.zeros(known.shape+(1,),np.float32)
    for s in (4,10,25,60,140,300):
        w=G(known,s)[...,None]; c=blur(I*known[...,None],s)/np.maximum(w,1e-5); t=np.clip(w*6,0,1)*(1-wt); bg+=c*t; wt+=t
    bg=bg/np.maximum(wt,1e-4); m=G(known,2.5)[...,None]*known[...,None]; bg=I*m+bg*(1-m)
    bg=bg[T:,M0:M0+W]
    if n=='pizza': bg=bg*.5
    # предмет: чистые края, свет
    al=np.clip((al-.12)/.80,0,1); solid=al>.96; ix=DT(~solid,return_distances=False,return_indices=True); fg=I[ix[0],ix[1]]; e=(al<.96)[...,None]; fg=np.where(e,fg,I)
    fg=np.clip(np.clip(fg*gain,0,None)**gam,0,1)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); xx=xx/W-.5; yy=yy/H
    if n in('jager','cola','chips','fish'):   # чужой фон меняем на свою тёмную сцену: тёплый свет за предметом и тёмная стойка
        g=np.exp(-((xx/.42)**2+((yy-.52)/.36)**2)); hz={'fish':.60}.get(n,.86); fl=np.clip((yy-hz)/.02,0,1); q={'jager':(.10,.16,.09),'cola':(.20,.045,.03),'chips':(.15,.10,.05),'fish':(.16,.10,.05)}[n]
        wall=np.array([.012,.014,.013])+g[...,None]*np.array(q); fr=np.array([.035,.022,.014])+np.exp(-((xx/.33)**2+((yy-.90)/.055)**2))[...,None]*np.array([.12,.075,.04])*1.1
        gr=G(np.random.default_rng(3).normal(size=(H,W)),(1.2,28))*3; fr=fr*(1+gr[...,None]*.5); bg=(wall*(1-fl[...,None])+fr*fl[...,None]).astype(np.float32)
        s=al[T:,M0:M0+W]; sh=G(np.where(yy>(.3 if n=='fish' else base-.05),s,0),(9,22)); sh=np.roll(sh,int(.012*H),0); bg*=1-np.clip(sh*1.5,0,.88)[...,None]
    v=np.clip(1.12-(xx*xx*1.5+(yy-.55)**2*1.1),0,1)[...,None]; bg=np.clip(bg,0,1)*v
    if n not in('jager','cola','chips','fish'): bg=np.clip(bg*1.12,0,1)**.95
    Image.fromarray((bg*255+np.random.default_rng(1).random(bg.shape)*.99).clip(0,255).astype(np.uint8)).save(O+n+'-bg.webp',quality=80,method=6)
    # тень предмета на кожу и рамку, только над окном
    yy2=(np.arange(H+T)/H)[:,None]; r=np.clip((TOP+.16-yy2)/.12,0,1); sd=np.roll(G(al,14),10,0); sd[:14]=0; sd=sd*r*.55; oa=al+sd*(1-al); rgb=fg*(al/np.maximum(oa,1e-4))[...,None]
    cut=((1+TOP-yy2)>0); oa=oa*cut
    Image.fromarray((np.dstack([rgb,oa])*255+.5).clip(0,255).astype(np.uint8)).save(O+n+'.webp',quality=84,method=6)
    print(n,round(k,2),[os.path.getsize(O+n+x)//1024 for x in('.webp','-bg.webp')],flush=True)
