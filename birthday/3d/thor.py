from lib import *
NAV,PLT,MAIL,GLD,LEA=(.016,.020,.034),(.042,.050,.074),(.30,.32,.36),(.55,.36,.12),(.05,.028,.018)
P0=torso(1.06)+legs(1.1,1.14,.02)+arm('L',(-.45,0,1.68),(-.63,-.04,1.38),(-.13,-.34,1.50),1.16,hand=1.1,side=-1,fk=(1,-.1,.35))+arm('R',(.45,0,1.68),(.68,.02,1.38),(.66,-.26,1.66),1.16,hand=1.12,side=1,fk=(.0,-.2,1))
V,T,N=sculpt(P0,(-1,-.7,-.02),(1,.45,2.12),VOX(),2,0.); p=Paint(V,N,P0); x,z,ax,q=p.x,p.z,p.ax,p.q; one=np.ones(len(V),F)
arms=p.part('Lup','Lbic','Lfo','Lh','Rup','Rbic','Rfo','Rh'); legm=p.part('Lthigh','Lquad','Lshin','Lcalf','Lknee','Lfoot','Rthigh','Rquad','Rshin','Rcalf','Rknee','Rfoot'); tor=~arms&~legm; fr=N[:,1]<.3
p.set(one,NAV,0,.42,(0,.9,.1))
def pan(pts,h,c,rou=.34,fx=(0,.8,.15),m=tor,met=0.,st=False,trim=None):
    d=poly(q,pts); p.set((d<0)&m,c,met,rou,fx); p.add(plate(d,h,.009),m*1.); p.seam(d,.006,.010,m*1.)
    if trim: k=(d<0)&(d>-.011)&m; p.set(k*1.,trim,1,.24,(0,0,.4)); p.add(.005*k); p.seam(d+.012,.004,.005,m*1.)
    if st: p.stitch(d+.02,z+x*.6,m*1.,off=0.)
def knot(m,sc=22,w=.0065,dep=.008):                                        # плетёный узор
    u,w_=ax*sc,z*sc; a=np.sin(u*3.14)+np.sin(w_*3.14); b=np.sin((u+w_)*2.2)*np.sin((u-w_)*2.2); p.h-=np.asarray(dep*(1-sm(.0,.22,np.abs(b)))*m,F); p.occ=np.maximum(p.occ,.7*(1-sm(0,.2,np.abs(b)))*m)
pan([(0,1.88),(.10,1.88),(.25,1.80),(.36,1.70),(.37,1.56),(.31,1.43),(.16,1.36),(0,1.33)],.018,PLT,.32,trim=(.33,.35,.40))
pan([(0,1.80),(.055,1.80),(.075,1.60),(.05,1.38),(0,1.36)],.014,(.020,.024,.036),.3); knot((poly(q,[(0,1.80),(.055,1.80),(.075,1.60),(.05,1.38),(0,1.36)])<-.008)&tor,30)
for a_,b_ in(((.075,1.60),(.35,1.63)),((.06,1.47),(.33,1.50))): p.seam(pline(q,[a_,b_]),.007,.012,(tor&fr)*1.)
pan([(0,1.315),(.15,1.34),(.29,1.40),(.30,1.27),(.22,1.20),(0,1.19)],.014,PLT,.34,trim=(.20,.21,.25)); pan([(0,1.175),(.21,1.185),(.25,1.09),(0,1.075)],.012,PLT,.36)
for xx in(.07,.14,.21): p.seam(ax-xx-.12*(z-1.2),.006,.009,(tor&fr&(z<1.31)&(z>1.09))*1.)
pan([(.0,1.0),(.10,1.02),(.13,.80),(.07,.70),(0,.69)],.022,(.028,.030,.044),.36,m=tor|legm,trim=(.33,.35,.40)); knot((poly(q,[(.0,1.0),(.10,1.02),(.13,.80),(.07,.70),(0,.69)])<-.02),26)
pan([(.145,1.02),(.27,1.05),(.30,.82),(.19,.76)],.020,(.022,.024,.036),.38,m=tor|legm,trim=(.20,.21,.25))
def chain(m,t_,a_,L,sc=.021,r=.09):                                          # кольчуга: ряды колец
    u,w_=a_*2*np.pi*r/sc,t_*L/sc*1.15; row=np.floor(w_); fu=np.modf(np.abs(u+.5*(row%2)))[0]-.5; fw=np.modf(np.abs(w_))[0]-.5; d=np.hypot(fu,fw*.9); ring=1-sm(.05,.17,np.abs(d-.33))
    p.set(m*1.,MAIL,1.,.30,(0,0,.3)); p.h+=np.asarray(.0055*ring*m,F); p.occ=np.maximum(p.occ,.75*(1-ring)*m)
for s,n in((-1,'L'),(1,'R')):
    t,a,Lg=p.limb(n+'up'); chain(p.part(n+'up',n+'bic'),t,a,Lg,.023); 
    d=p.dist(n+'delt'); m=p.part(n+'delt',n+'up')&(z>1.60); p.set(((d<.012)&m)*1.,PLT,.0,.33,(0,.7,.2)); p.add(.022*((d<.012)&m)); p.seam(d-.012,.007,.012,m*1.); p.seam(z-1.745+.35*(ax-.42),.006,.010,(m&(d<.012))*1.); k=np.abs(d-.004)<.006; p.set((k&m)*1.,(.33,.35,.40),1,.25)
    t,a,Lg=p.limb(n+'fo'); m=p.part(n+'fo',n+'fob'); p.set(m*1.,(.035,.040,.058),.0,.34,(0,.8,.2)); d=np.abs(t-.58)-.34; p.add(plate(d*Lg,.020,.008),m*1.); p.seam(d*Lg,.006,.012,m*1.); k=(np.abs(d*Lg+.012)<.008)&m; p.set(k*1.,GLD,1,.27,(0,0,.6)); p.add(.006*k)
    k=m&(np.abs(a)<.16)&(d<-.09); u,w_=a*14,t*7; b=np.sin((u+w_)*3.1)*np.sin((u-w_)*3.1); p.h-=np.asarray(.008*(1-sm(0,.25,np.abs(b)))*k,F); p.occ=np.maximum(p.occ,.7*(1-sm(0,.22,np.abs(b)))*k)
    chain(m&(t<.22),t,a,Lg)
    m=p.part(n+'h'); p.set(m*1.,(.42,.235,.165),0,.48,(0,.25,0)); 
    m=p.part(n+'thigh',n+'quad'); t,a,Lg=p.limb(n+'thigh'); p.seam((np.abs(a)-.14)*.6,.006,.009,m*1.); d=np.maximum(np.abs(a)-.10,np.abs(t-.74)-.14)*.55; p.set((d<0)&m,PLT,0,.36,(0,.8,.2)); p.add(plate(d,.014),m*1.); p.seam(d,.006,.010,m*1.)
    kk=(p.dist(n+'knee')<.010)&(p.y<-.03); p.set(kk*1.,(.24,.26,.30),1,.26,(0,0,1)); p.add(.020*kk); p.seam(p.dist(n+'knee')-.012,.007,.012,(p.y<-.02)*1.)
    t,a,Lg=p.limb(n+'shin'); m=p.part(n+'shin',n+'calf'); d=np.maximum(np.abs(a)-.17,np.abs(t-.50)-.36)*.5; p.set((d<0)&m,PLT,.0,.33,(0,.6,.3)); p.add(plate(d,.022),m*1.); p.seam(d,.007,.012,m*1.); k=(d<0)&(d>-.012)&m; p.set(k*1.,(.33,.35,.40),1,.25); p.add(.005*k); p.seam(a*.5,.007,.010,(m&(d<-.02))*1.)
    straps(p,n+'shin',(.30,.70),.012,LEA,m,.4,.026)
    f_=p.part(n+'foot'); p.set(f_*1.,(.022,.022,.028),0,.36,(0,.8,.2)); p.set((f_&(z<.036))*1.,(.01,.01,.01),0,.7,(0,0,0)); p.seam(z-.037,.006,.008,f_*1.); p.seam(p.y+.09,.007,.010,f_*1.); p.seam(p.y+.15,.007,.010,f_*1.)
belt(p,1.04,.036,LEA,.36,~arms,.22,.026); k=(np.abs(np.abs(z-(1.04+.22*ax**2))-.027)<.006)&~arms&(p.dist('pelvis','belly')<.06); p.set(k*1.,GLD,1,.26,(0,0,.5))
emit_body('body',p,T); st=mat('steel',(.55,.57,.62),1,.24,noise=12); dst=mat('dst',(.33,.35,.39),1,.30,noise=9); gld=mat('gld',GLD,1,.26,noise=16); lea=mat('lea',(.10,.045,.022),0,.45,coat=.2,noise=50)
for zz,xx,yy in((1.715,.215,-.215),(1.555,.215,-.238),(1.425,.165,-.215)):                   # диски на груди
    for s in(-1,1): lathe('disc',[(0,.022),(.012,.022),(.016,.016),(.030,.018),(.034,.011),(.050,.011),(.056,.004),(.058,-.03)],st,(s*xx,yy,zz),(82,0,s*20 if zz>1.6 else s*12))
box('bk',(0,-.222,1.04),(.060,.018,.046),gld,.010); lathe('bk2',[(0,.012),(.018,.010),(.024,.002),(.032,.006),(.036,0)],st,(0,-.243,1.04),(90,0,0))
# плащ: длинные складки, плечи прихвачены застёжками
nu,nv=260,260; U,W=np.meshgrid(np.linspace(-1,1,nu),np.linspace(0,1,nv)); half=.40+.56*W**1.15; X=U*half+.04*W*np.sin(W*3+1); amp=.012+.075*W**.8
Y=.165+.14*W+amp*(np.sin(U*13+1.2*np.sin(W*2.2))+.45*np.sin(U*27+W*2.5+.7))-.10*np.abs(U)**4*(1-W); Z=1.80-1.70*W+.10*(1-np.abs(U)**2)*(1-W)*.6-.02*np.sin(U*13)*W
G=np.stack([X,Y,Z],-1).reshape(-1,3); I=np.arange(nu*nv).reshape(nv,nu); T2=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); cp=mesh('cape',G,T2); so=cp.modifiers.new('s','SOLIDIFY'); so.thickness=.012; shade_cloth(cp,(.24,.004,.010),.62,.55,46)
for s in(-1,1): lathe('clasp',[(0,.020),(.02,.018),(.028,.010),(.046,.012),(.054,.002),(.054,-.03)],gld,(s*.335,-.105,1.80),(62,0,s*24))
# микрофон продолжает тот, что на фото; молот
mc=p.prims['Lhpalm'].c; blk=mat('mic',(.012,.012,.014),0,.33,coat=.3)
yy=float(mc[1])-.024; tube('mic',[(-.085,yy+.03,1.24),(-.075,yy+.01,1.36),(-.052,yy,1.56),(-.034,yy-.01,1.70),(-.020,yy-.02,1.80),(-.016,yy-.02,1.89)],[.027,.031,.036,.046,.060,.064],blk); lathe('mring',[(.040,-.008),(.047,-.006),(.047,.006),(.040,.008)],st,(-.043,yy-.003,1.635),(0,6,0),48)
hc=p.prims['Rhpalm'].c; tilt=8; ax_=nrm(v(math.sin(math.radians(tilt)),-.05,math.cos(math.radians(tilt)))); g=hc+v(0,-.02,0)
tube('grip',[tuple(g+ax_*t) for t in(-.24,-.1,.1,.30)],.026,lea)
for t in np.arange(-.21,.27,.030): lathe('wr',[(.026,-.006),(.031,0),(.026,.006)],lea,tuple(g+ax_*t),(0,tilt,0),28)
lathe('pom',[(0,-.02),(.030,-.016),(.036,0),(.030,.014),(0,.018)],dst,tuple(g-ax_*.25),(0,tilt,0)); H=g+ax_*.385
def hb(off,h,mt,bev): box('hm',tuple(H+v(math.cos(math.radians(tilt)),0,-math.sin(math.radians(tilt)))*off),h,mt,bev,(0,tilt,0))
hb(0,(.150,.098,.098),dst,.022); hb(-.158,(.038,.108,.108),st,.030); hb(.158,(.038,.108,.108),st,.030); hb(-.112,(.006,.104,.104),gld,.004); hb(.112,(.006,.104,.104),gld,.004); lathe('col',[(.032,0),(.050,.004),(.050,.024),(.036,.030)],gld,tuple(H-ax_*.122),(0,tilt,0),40)
for i in range(3): r_=.045-.013*i; lathe('rn',[(r_-.0035,0),(r_-.0035,.005),(r_+.0035,.005),(r_+.0035,0)],gld,tuple(H+v(0,-.0985,0)),(90,0,0),48)
head_shadow((0,-.02,2.36),(.34,.36,.42)); main('thor',(-1.06,1.06,-.04,2.42))
