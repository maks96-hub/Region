from lib import *
Q=sys.argv[1] if len(sys.argv)>1 else 'lo'
RED,GOLD,GUN=(.30,.008,.012),(.62,.34,.09),(.055,.06,.07)
P0=torso(1.04)+legs(1.1,1.12)+arm('L',(-.43,0,1.68),(-.60,.04,1.32),(-.66,-.13,1.03),1.12,hand=1.12,side=1)+arm('R',(.43,0,1.68),(.62,.02,1.36),(.60,-.36,1.50),1.12,hand=0)
# раскрытая ладонь к зрителю
pc=v(.60,-.47,1.60); P0+=[RB('Rhpalm',pc,(.068,.03,.07),.026,.03,(-8,0,0)),RC('Rhth',pc+v(-.06,0,-.02),pc+v(-.125,-.02,.05),.024,.019,.012)]
for i in range(4):
    a=(i-1.5)*.10; b=pc+v((i-1.5)*.036,0,.062); m=b+v(math.sin(a)*.075,-.012,.075-abs(i-1.4)*.008); P0+=[RC(f'Rhfin{i}a',b,m,.0205,.019,.006),RC(f'Rhfin{i}b',m,m+v(math.sin(a)*.05,-.03,.050),.0185,.015,.004)]
V,T,N=sculpt(P0,(-1,-.75,-.02),(1,.45,2.12),VOX(),2,0.)
p=Paint(V,N,P0); x,z,ax,q=p.x,p.z,p.ax,p.q; one=np.ones(len(V),F)
def paint(m,c,rou=.24,fx=(0,0,1)): p.set(m,c,.92,rou,fx)
paint(one,GUN,.38,(0,0,.5))
arms=p.part('Lup','Lbic','Lfo','Lh','Rup','Rbic','Rfo','Rh','Ldelt','Rdelt'); legm=p.part('Lthigh','Lquad','Lshin','Lcalf','Lknee','Lfoot','Rthigh','Rquad','Rshin','Rcalf','Rknee','Rfoot'); tor=~arms&~legm
fr=(N[:,1]<.35)
def pl(pts,h,c,m=tor,rou=.22,bev=.012,sym=True,line=.008):
    d=poly(q if sym else p.qx,pts); k=(d<0)&m; paint(k*1.,c,rou); p.add(plate(d,h,bev),m*1.); p.seam(d-.002,line,.010,m*1.); return d
# торс
paint(tor*1.,GUN); hipm=tor|p.part('Lthigh','Rthigh','Lquad','Rquad')
for zz in np.arange(1.07,1.40,.046): p.seam(z-zz-.10*ax**1.5,.006,.012,(tor&fr)*1.)
pl([(.13,1.40),(.28,1.46),(.31,1.30),(.235,1.12),(.15,1.10),(.12,1.25)],.016,GOLD)
pl([(0,1.385),(.115,1.40),(.10,1.30),(0,1.285)],.012,RED); pl([(0,1.272),(.098,1.287),(.105,1.19),(0,1.175)],.012,GOLD,rou=.3); pl([(0,1.162),(.107,1.177),(.13,1.08),(0,1.06)],.012,RED)
pl([(0,1.90),(.10,1.90),(.215,1.835),(.345,1.73),(.36,1.60),(.325,1.475),(.17,1.405),(0,1.395)],.026,RED,rou=.17)
pl([(.115,1.86),(.20,1.80),(.315,1.70),(.30,1.665),(.17,1.70),(.12,1.76)],.036,GOLD,rou=.2)
pl([(.15,1.66),(.31,1.63),(.315,1.52),(.18,1.445),(.12,1.50)],.034,RED,rou=.16)
p.seam(pline(q,[(.0,1.50),(.12,1.50)]),.006,.010,(tor&fr)*1.); p.seam(pline(q,[(.07,1.90),(.085,1.76),(.12,1.72)]),.006,.012,(tor&fr)*1.)
for k in range(4): p.seam(pline(q,[(.20+.03*k,1.475+.012*k),(.215+.03*k,1.505+.012*k)]),.006,.010,(tor&fr)*1.)
pl([(0,1.045),(.12,1.06),(.215,1.09),(.23,.99),(.12,.86),(.055,.80),(0,.80)],.016,RED,hipm); pl([(.02,1.03),(.10,1.035),(.075,.90),(.02,.86)],.026,GOLD,hipm)
paint((p.part('Ltrap','Rtrap')&(z<1.915)&(poly(q,[(0,1.90),(.10,1.90),(.215,1.835),(.345,1.73),(.36,1.60),(0,1.6)])>0))*1.,RED,.18)
p.seam(p.dist('Ltrap','Rtrap')-.0,.004,.0,0.)
# бёдра, колени, голени
for s,n in((-1,'L'),(1,'R')):
    t,a,Lg=p.limb(n+'thigh'); m=p.part(n+'thigh',n+'quad')&~(poly(q,[(0,1.045),(.12,1.06),(.215,1.09),(.23,.99),(.12,.86),(.055,.80),(0,.80)])<0); a=a*s
    paint(m*1.,GOLD,.27)
    d=np.maximum(np.abs(a-.0)-.13,np.abs(t-.52)-.36)*.6; paint((d<0)&m,RED,.18); p.add(plate(d,.018),m*1.); p.seam(d,.008,.010,m*1.)
    d=np.maximum(np.abs(a-.0)-.055,np.abs(t-.50)-.26)*.6; p.add(plate(d,.010,.01),m*1.); p.seam(d,.006,.006,m*1.)
    for tt in(.22,.40,.58,.76): p.seam((t-tt)*Lg,.006,.008,(m&(np.abs(a)>.13))*1.)
    p.seam((np.abs(a)-.27)*.55,.006,.008,m*1.)
    t,a,Lg=p.limb(n+'shin'); a=a*s; m=p.part(n+'shin',n+'calf'); paint(m*1.,RED,.18)
    d=np.maximum(np.abs(a)-.10,np.abs(t-.52)-.34)*.5; p.add(plate(d,.022),m*1.); p.seam(d,.008,.012,m*1.)
    d=np.maximum(np.abs(a-.19)-.055,np.abs(t-.45)-.26)*.5; paint((d<0)&m,GOLD,.26); p.add(plate(d,.012),m*1.); p.seam(d,.006,.010,m*1.); d=np.maximum(np.abs(a+.19)-.055,np.abs(t-.45)-.26)*.5; paint((d<0)&m,GOLD,.26); p.add(plate(d,.012),m*1.); p.seam(d,.006,.010,m*1.)
    for tt in(.30,.42): p.seam((t-tt)*Lg+.10*np.abs(a),.005,.008,(m&(np.abs(a)<.10))*1.)
    k=p.part(n+'knee'); d=p.dist(n+'knee')-.004; k=(d<.006)&(p.y<-.03); paint(k*1.,GOLD,.2); p.add(.018*k); p.seam(d-.008,.008,.012,(p.y<-.02)*1.*p.part(n+'knee',n+'shin',n+'thigh',n+'quad'))
    m=p.part(n+'foot'); paint(m*1.,RED,.2); yy=p.y; p.seam(yy+.10,.007,.010,m*1.); p.seam(yy+.02,.007,.010,m*1.); paint((m&(yy<-.165))*1.,GOLD,.25); p.seam(yy+.165,.007,.010,m*1.); paint((m&(z<.028))*1.,GUN); p.seam(z-.03,.005,.006,m*1.)
    t,a,Lg=p.limb(n+'shin'); m=p.part(n+'shin',n+'calf',n+'foot'); d=np.abs(t-.90)-.035; paint((d<0)&m&(z>.09),GOLD,.25); p.add(plate(d*.4,.014),(m&(z>.09))*1.); p.seam(d*.4,.006,.010,(m&(z>.09))*1.)
    # руки
    t,a,Lg=p.limb(n+'up'); m=p.part(n+'up',n+'bic'); paint(m*1.,GOLD,.27)
    for tt in(.46,.60,.74,.86): p.seam((t-tt)*Lg,.006,.009,m*1.)
    p.seam((np.abs(a)-.12)*.5,.006,.008,(m&(t<.74))*1.); d=np.maximum(np.abs(a)-.075,np.abs(t-.60)-.10)*.45; paint((d<0)&m,GUN,.3); p.add(plate(d,.010),m*1.)
    m=p.part(n+'delt'); paint(m*1.,RED,.16); c=p.prims[n+'delt'].c; r=np.linalg.norm((V-c)[:,[0,2]]*v(1,1),axis=1); p.add(.022*m); 
    p.seam(p.dist(n+'delt')-.006,.010,.012,((p.dist(n+'delt')<.03)&~m)*1.); p.seam(z-1.735+.25*(ax-.40),.006,.010,m*1.); p.seam(z-1.665+.25*(ax-.40),.006,.010,m*1.); paint((m&(z<1.60-.25*(ax-.40)))*1.,GOLD,.24); p.seam(z-1.60+.25*(ax-.40),.007,.012,m*1.)
    t,a,Lg=p.limb(n+'fo'); m=p.part(n+'fo',n+'fob'); paint(m*1.,RED,.17); p.add(.016*sm(.10,.16,t)*(1-sm(.88,.92,t)),m*1.)
    d=np.maximum(np.abs(a)-.10,np.abs(t-.52)-.26)*.4; p.add(plate(d,.014),m*1.); p.seam(d,.007,.010,m*1.)
    for tt in(.13,.80,.92): p.seam((t-tt)*Lg,.006,.010,m*1.)
    paint((m&(t>.92))*1.,GOLD,.24); paint((m&(t<.13))*1.,GUN,.3); p.seam((np.abs(a)-.25)*.4,.006,.009,m*1.)
    for tt in(.36,.46): p.seam((t-tt)*Lg,.005,.008,(m&(np.abs(a)<.10))*1.)
m=p.part('Lh','Rh'); paint(m*1.,RED,.2); fin=p.part('Lhfin','Lhth','Rhfin','Rhth'); paint(fin*1.,GUN,.3); k=p.part('Lhknu','Rhfin0a','Rhfin1a','Rhfin2a','Rhfin3a'); paint(k*1.,GOLD,.24)
rd=np.hypot(x-pc[0],z-pc[2]+.004); m2=p.part('Rhpalm'); paint((m2&(rd<.052))*1.,GUN,.3); p.seam(rd-.052,.007,.01,m2*1.)
ne=p.part('neck')|(z>1.915); paint(ne*1.,GUN,.35)
for zz in(1.93,1.96,1.99): p.seam(z-zz,.006,.008,ne*1.)
emit_body('body',p,T)
steel=mat('steel',(.45,.47,.5),1,.22,noise=14); glow=mat('glow',(.45,.85,1),em=16); core=mat('core',(.85,.97,1),em=26)
yb=-.262
def disc(c,R,rx,mm=core):
    lathe('d',[(0,.006),(R*.42,.006),(R*.45,.0),(R*.45,-.01)],mm,c,(rx,0,0)); lathe('r1',[(R*.46,-.01),(R*.46,.010),(R*.54,.012),(R*.56,.002),(R*.56,-.01)],steel,c,(rx,0,0)); lathe('gl',[(R*.56,.003),(R*.84,.003)],glow,c,(rx,0,0)); lathe('r2',[(R*.82,-.01),(R*.84,.010),(R*.98,.014),(R*1.05,.004),(R*1.05,-.02)],steel,c,(rx,0,0))
    for i in range(10):
        an=2*math.pi*i/10; rr=R*.70; box('b',(c[0]+rr*math.cos(an),c[1]-.006,c[2]+rr*math.sin(an)),(R*.05,.008,R*.13),steel,.003,(0,90-math.degrees(an),0))
disc((0,yb,1.605),.074,90); lathe('palmglow',[(0,.004),(.032,.004),(.034,0)],core,(pc[0],pc[1]-.034,pc[2]-.004),(82,0,0)); lathe('palmr',[(.034,-.006),(.036,.008),(.046,.008),(.05,-.006)],steel,(pc[0],pc[1]-.034,pc[2]-.004),(82,0,0))
head_shadow((0,-.02,2.36),(.34,.36,.42))
main('ironman',(-1,1,-.04,2.16),env=.16)
