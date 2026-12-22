from lib import *
BLU,DBL,WHT,RED,LEA=(.018,.050,.155),(.010,.026,.085),(.62,.62,.60),(.34,.010,.016),(.13,.045,.018)
P0=torso(1.05)+legs(1.08,1.12,.02)+arm('L',(-.44,0,1.68),(-.62,.05,1.32),(-.63,-.12,1.02),1.10,hand=1.12,side=1)+arm('R',(.44,0,1.68),(.64,.02,1.36),(.56,-.30,1.14),1.10,hand=1.0,side=1)
V,T,N=sculpt(P0,(-1,-.65,-.02),(1,.45,2.12),VOX(),2,0.); p=Paint(V,N,P0); x,z,ax,q=p.x,p.z,p.ax,p.q; one=np.ones(len(V),F)
arms=p.part('Lup','Lbic','Lfo','Lh','Rup','Rbic','Rfo','Rh'); legm=p.part('Lthigh','Lquad','Lshin','Lcalf','Lknee','Lfoot','Rthigh','Rquad','Rshin','Rcalf','Rknee','Rfoot'); tor=~arms&~legm; fr=N[:,1]<.3
p.set(one,BLU,0,.52,(1,0,0))
# чешуя на груди и плечах
f,g,_=cells(ax+.02,z,30,34); k=tor&(z>1.40)|p.part('Lup','Rup'); p.h+=np.asarray(-.0045*(1-sm(.0,.006,np.minimum(f,g)))*k,F); p.occ=np.maximum(p.occ,.55*(1-sm(0,.005,np.minimum(f,g)))*k); p.set(k*1.,BLU,.35,.36,(0,0,.5))
def pan(pts,h,c,rou,fx,m=tor,st=True,met=0.):
    d=poly(q,pts); p.set((d<0)&m,c,met,rou,fx); p.add(plate(d,h,.008),m*1.); p.seam(d,.006,.009,m*1.)
    if st: p.stitch(d+.014,z+x*.6,m*1.,off=0.,r=.0032)
pan([(.115,1.90),(.215,1.85),(.36,1.74),(.345,1.665),(.235,1.72),(.165,1.77)],.016,DBL,.36,(0,.9,.1))       # лямки
pan([(.235,1.72),(.345,1.66),(.375,1.55),(.33,1.44),(.27,1.45),(.285,1.58)],.014,DBL,.4,(0,.9,.1))
pan([(0,1.415),(.16,1.43),(.33,1.47),(.335,1.43),(.18,1.385),(0,1.37)],.016,DBL,.36,(0,.9,.1))
# полосы на животе
k=tor&(z<1.385)&(z>1.05); w=np.floor((ax+.0265)/.053); p.set(k*1.,np.where((w%2==0)[:,None],v(*RED),v(*WHT)),0,.5,(.9,0,0)); p.seam(np.abs(np.mod(ax+.0265,.053)-.0265)-.0265,.005,.008,k*1.); p.add(.006*sm(.0,.012,.0265-np.abs(np.mod(ax+.0265,.053)-.0265))*k)
pan([(.215,1.39),(.33,1.43),(.33,1.2),(.235,1.06),(.185,1.06)],.012,DBL,.42,(0,.9,.1))
for zz in(1.33,1.25,1.17): p.seam(z-zz+.35*(ax-.2),.006,.009,(tor&fr&(ax>.21)&(z<1.4)&(z>1.05))*1.)
pan([(0,1.0),(.20,1.03),(.215,.96),(.11,.86),(0,.84)],.008,DBL,.5,(1,0,0))
for s,n in((-1,'L'),(1,'R')):
    t,a,Lg=p.limb(n+'thigh'); a=a*s; m=p.part(n+'thigh',n+'quad'); p.set(m*1.,BLU,0,.55,(1,0,0))
    p.seam((np.abs(a)-.15)*.6,.006,.008,m*1.); p.stitch((np.abs(a)-.15)*.6-.014,t*Lg,m*1.,off=0.,r=.0032)
    d=np.maximum(np.abs(a)-.10,np.abs(t-.56)-.25)*.55; p.set((d<0)&m,DBL,0,.45,(0,.9,0)); p.add(plate(d,.011,.007),m*1.); p.seam(d,.006,.008,m*1.); 
    for tt in(.42,.56,.70): p.seam((t-tt)*Lg,.005,.007,(m&(d<0))*1.)
    kk=(p.dist(n+'knee')<.006)&(p.y<-.03); p.set(kk*1.,DBL,0,.36,(0,.8,.2)); p.add(.016*kk); p.seam(p.dist(n+'knee')-.009,.007,.010,(p.y<-.02)*1.)
    t,a,Lg=p.limb(n+'shin'); m=p.part(n+'shin',n+'calf'); d=(.14-t)*Lg-.08*np.cos(a*6.28); b=m&(d<0); p.set(b*1.,RED,0,.33,(0,1,.15)); p.add(plate(d,.020,.007),m*1.); p.seam(d,.007,.012,m*1.); p.stitch(d+.016,a,b*1.,off=0.,pitch=.03,r=.0035)
    dd=np.maximum(np.abs(a)-.07,-(t-.30))*.5; p.seam((np.abs(a)-.075)*.5,.006,.009,(b&(t>.25))*1.)
    straps(p,n+'shin',(.42,.62,.82),.013,(.075,.018,.014),b,.36,.010)
    f_=p.part(n+'foot'); p.set(f_*1.,RED,0,.32,(0,1,.15)); p.set((f_&(z<.036))*1.,(.02,.012,.01),0,.7,(0,0,0)); p.seam(z-.037,.006,.008,f_*1.); p.seam(p.y+.12,.007,.009,f_*1.); p.stitch(p.y+.105,x,f_*1.,off=0.,r=.0035)
    t,a,Lg=p.limb(n+'up'); m=p.part(n+'up',n+'bic'); d=np.abs((t-.62)*Lg)-.030; p.set((d<0)&m,WHT,0,.5,(1,0,0)); p.add(plate(d,.007,.005),m*1.); p.seam(d,.005,.008,m*1.); p.set((np.abs((t-.62)*Lg)<.010)&m,RED,0,.5,(1,0,0))
    t,a,Lg=p.limb(n+'fo'); m=p.part(n+'fo',n+'fob'); d=(.24-t)*Lg; p.set((d<0)&m,RED,0,.34,(0,1,.15)); p.add(plate(d,.018,.007),m*1.); p.seam(d,.007,.011,m*1.); p.stitch(d+.014,a*.5,m*1.,off=0.,r=.0035); straps(p,n+'fo',(.45,.66,.87),.012,(.075,.018,.014),m,.36,.010); p.seam(np.abs(a)*.4,.006,.008,(m&(t>.24))*1.)
    m=p.part(n+'h'); p.set(m*1.,RED,0,.36,(0,1,.1)); p.set(p.part(n+'hknu')*1.,(.10,.02,.016),0,.4,(0,.6,0))
d=1.90-z+.22*ax; p.set((d<0)&tor,DBL,0,.4,(0,.9,.1)); p.add(plate(d,.014,.006),tor*1.); p.seam(d,.006,.009,tor*1.); p.stitch(d+.013,x,tor*1.,off=0.,r=.0032)
belt(p,1.045,.034,LEA,.36,~arms,.22,.024)
emit_body('body',p,T); st=mat('steel',(.62,.64,.68),1,.2,noise=14); lea=mat('lea',LEA,0,.4,coat=.3,noise=60); red=mat('red',(.42,.008,.014),.8,.25,coat=.6); blu=mat('blu',(.014,.055,.23),.8,.25,coat=.6); sil=mat('sil',(.70,.72,.76),1,.24)
def star(c,R,h,mt,rx,ry=0,rz=0):
    V=[(0,0,h)]+[((R if i%2==0 else R*.40)*math.sin(i*math.pi/5),(R if i%2==0 else R*.40)*math.cos(i*math.pi/5),0) for i in range(10)]; o=mesh('star',V,[(0,(i+1)%10+1,i+1) for i in range(10)],mt,False); o.location=c; o.rotation_euler=[math.radians(a) for a in(rx,ry,rz)]; return o
star((0,-.236,1.585),.118,.030,mat('starm',(.80,.81,.83),.55,.38),80)
box('bk',(0,-.215,1.045),(.052,.016,.040),st,.008); box('bk2',(0,-.232,1.045),(.032,.006,.022),lea,.004)
for xx in(-.215,-.14,.14,.215): r=22*(1 if xx>0 else -1)*(abs(xx)>.18); yy=-.150 if abs(xx)>.18 else -.186; box('pouch',(xx,yy,1.045+.22*xx*xx),(.030,.028,.044),lea,.010,(0,0,r)); box('flap',(xx,yy-.022,1.068+.22*xx*xx),(.032,.014,.018),lea,.006,(0,0,r)); lathe('btn',[(0,.004),(.006,.003),(.008,0)],st,(xx,yy-.038,1.062+.22*xx*xx),(90,0,0),24)
# щит
c=(.60,-.46,1.07); R=.375; rot=(78,0,14); dome=lambda r:.085*(1-(r/R)**2)
def ring(a,b,mt,lift=0.): lathe('sh',[(a+(b-a)*i/10,dome(a+(b-a)*i/10)+lift*math.sin(min(1,max(0,i/10))*math.pi)**.25) for i in range(11)],mt,c,rot,160)
ring(.0,.128,blu); ring(.131,.206,red); ring(.209,.286,sil); ring(.289,.362,red); lathe('rim',[(.360,-.012),(.362,.008),(.370,.014),(.378,.006),(.378,-.016),(.36,-.02)],st,c,rot,160)
for r in(.1295,.2075,.2875): lathe('gr',[(r-.0025,dome(r)-.004),(r+.0025,dome(r)-.004)],mat('g',(.01,.01,.012),0,.6),c,rot,160)
from mathutils import Euler,Vector; e=Euler([math.radians(a) for a in rot]); n=e.to_matrix()@Vector((0,0,1)); s=star(Vector(c)+n*.074,.122,.020,sil,*rot)
head_shadow((0,-.02,2.36),(.34,.36,.42)); main('captain',(-1.02,1.02,-.04,2.16))
