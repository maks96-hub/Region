from lib import *
BLK,PAN,STR=(.012,.012,.015),(.022,.022,.028),(.05,.05,.058)
P0=torso(.88)+legs(.96,1.0,.03)+arm('L',(-.375,0,1.68),(-.55,.06,1.36),(-.42,-.18,1.10),1.0,hand=.95,side=1)+arm('R',(.375,0,1.68),(.55,.03,1.35),(.60,-.14,1.05),1.0,hand=.95,side=-1)
V,T,N=sculpt(P0,(-.95,-.6,-.02),(.95,.45,2.12),VOX(),2,0.); p=Paint(V,N,P0); x,z,ax,q=p.x,p.z,p.ax,p.q; one=np.ones(len(V),F)
p.set(one,BLK,0,.36,(.0,.75,.12)); arms=p.part('Lup','Lbic','Lfo','Lh','Rup','Rbic','Rfo','Rh'); legm=p.part('Lthigh','Lquad','Lshin','Lcalf','Lknee','Lfoot','Rthigh','Rquad','Rshin','Rcalf','Rknee','Rfoot'); tor=~arms&~legm; fr=N[:,1]<.3
def pan(pts,h=.010,c=PAN,rou=.5,fx=(1,0,0),m=tor,st=True):
    d=poly(q,pts); p.set((d<0)&m,c,0,rou,fx); p.add(plate(d,h,.007),m*1.); p.seam(d,.006,.007,m*1.); 
    if st: p.stitch(d+.014,z*1.+x*.6,m*1.,off=0.,r=.0028)
pan([(.045,1.88),(.10,1.885),(.24,1.80),(.33,1.70),(.33,1.58),(.20,1.50),(.05,1.49)])                      # грудь
pan([(.05,1.47),(.19,1.48),(.235,1.40),(.17,1.26),(.05,1.24)],.007,BLK,.34,(0,.8,.15))
pan([(.05,1.22),(.165,1.24),(.19,1.13),(.05,1.115)],.007,PAN)
pan([(.30,1.55),(.36,1.50),(.30,1.20),(.205,1.13),(.20,1.24),(.255,1.40)],.012,STR,.42,(0,1,0))           # бока
pan([(.05,.98),(.19,1.01),(.21,.95),(.10,.86),(.05,.85)],.008,PAN)
p.seam(ax-.0,.012,.010,(tor&fr&(z>1.06))*1.)                                                                  # молния
k=(ax<.0125)&tor&fr&(z>1.09)&(z<1.93); p.set(k*1.,(.42,.43,.46),1,.28,(0,0,.5)); p.add(.006*k*(np.abs(np.modf(z/.018)[0]-.5)<.27))
p.stitch(ax-.027,z,(tor&fr&(z>1.09))*1.,off=0.,r=.003)
for s,n in((-1,'L'),(1,'R')):
    t,a,Lg=p.limb(n+'thigh'); a=a*s; m=p.part(n+'thigh',n+'quad')
    p.seam((np.abs(a-.02)-.12)*.6,.006,.007,(m&(t>.05))*1.); p.stitch((np.abs(a-.02)-.12)*.6+.014,t*Lg,m*1.,off=0.,r=.003)
    d=np.maximum(np.abs(a-.02)-.085,np.abs(t-.60)-.24)*.55; p.set((d<0)&m,PAN,0,.52,(1,0,0)); p.add(plate(d,.009,.006),m*1.); p.seam(d,.005,.006,m*1.)
    straps(p,n+'thigh',(.36,.50) if n=='R' else (.42,),.017,(.03,.03,.034),m)
    k=p.part(n+'knee')&(p.y<-.03); d=p.dist(n+'knee')-.002; p.set((d<.004)&(p.y<-.03),STR,0,.4,(0,1,0)); p.add(.016*((d<.004)&(p.y<-.03))); p.seam(d-.006,.007,.010,(p.y<-.02)*1.); 
    for zz in(.525,.56): p.seam(z-zz,.005,.006,k*1.)
    t,a,Lg=p.limb(n+'shin'); m=p.part(n+'shin',n+'calf'); b=(t>.16)&m; p.set(b*1.,(.016,.015,.017),0,.30,(0,.7,.25)); d=(.16-t)*Lg+.10*np.abs(a); p.add(plate(d,.014,.006),m*1.); p.seam(d,.006,.010,m*1.)
    p.seam((np.abs(a*s)-.0)*.5,.009,.008,b*1.)
    for tt in np.arange(.24,.96,.075): dd=np.maximum(np.abs((t-tt)*Lg+.25*np.abs(a))-.006,(np.abs(a)-.085)*.45); p.set((dd<0)&b,(.07,.07,.08),0,.45); p.add(plate(dd,.006,.004),b*1.)
    f=p.part(n+'foot'); p.set(f*1.,(.016,.015,.017),0,.28,(0,.6,.3)); p.set((f&(z<.035))*1.,(.01,.01,.01),0,.7,(0,0,0)); p.seam(z-.036,.006,.007,f*1.); p.seam(p.y+.13,.006,.006,f*1.); 
    m=p.part(n+'up',n+'bic',n+'delt'); t,a,Lg=p.limb(n+'up'); d=np.maximum(np.abs(a*s-.02)-.13,np.abs(t-.30)-.24)*.45; p.set((d<0)&m,PAN,0,.5,(1,0,0)); p.add(plate(d,.008,.006),m*1.); p.seam(d,.005,.007,m*1.); p.stitch(d+.012,t*Lg+a*.4,m*1.,off=0.,r=.0028)
    p.set((np.hypot(x-s*.405,z-1.70)<.030)&m&fr,(.32,.012,.016),0,.35); p.seam(np.hypot(x-s*.405,z-1.70)-.031,.005,.006,(m&fr)*1.)
    straps(p,n+'up',(.80,),.014,(.035,.035,.04),m)
    t,a,Lg=p.limb(n+'fo'); m=p.part(n+'fo',n+'fob'); d=np.abs(t-.60)-.27; p.set((d<0)&m,(.035,.036,.04),1.,.26,(0,0,1)); p.add(plate(d*Lg,.020,.008),m*1.); p.seam(d*Lg,.006,.012,m*1.)
    for tt in(.42,.60,.78): p.seam((t-tt)*Lg,.0055,.012,(m&(d<0))*1.); p.set((np.abs((t-tt)*Lg)<.0042)&m,(.10,.55,1.),0,.4,None,.30)
    dd=np.maximum(np.abs(a)-.055,np.abs(np.mod(t-.42,.18)-.09)-.055)*.35; k=(dd<0)&m&(t>.42)&(t<.78); p.set(k*1.,(.16,.62,1.),0,.35,None,.16); p.add(-.004*k)
    m=p.part(n+'h'); p.set(m*1.,(.014,.014,.016),0,.38,(0,.8,.1)); kn=p.part(n+'hknu'); p.set(kn*1.,(.05,.05,.056),0,.35,(0,0,.3))
c=p.part('neck')|((z>1.865)&(ax<.16)); d=1.90-z+.25*ax; p.set((d<0)&tor,BLK,0,.32,(0,.8,.2)); p.add(plate(d,.014,.006),tor*1.); p.seam(d,.006,.009,tor*1.); p.stitch(d+.012,x,tor*1.,off=0.,r=.003)
belt(p,1.055,.030,(.03,.03,.033),.34,~arms,.25,.022)
belt(p,.985,.012,(.03,.03,.033),.34,~arms&(p.x>-.4),.55,.014)
emit_body('body',p,T); st=mat('steel',(.42,.43,.46),1,.22,noise=16); red=mat('red',(.75,.012,.02),0,.2,coat=1); dk=mat('dk',(.02,.02,.022),0,.35,coat=.4)
yb=-.205; lathe('bk',[(0,.004),(.050,.004),(.053,0)],dk,(0,yb,1.058),(90,0,0)); lathe('bk2',[(.050,-.01),(.050,.012),(.060,.014),(.066,.006),(.066,-.02)],st,(0,yb,1.058),(90,0,0))
for s in(-1,1): mesh('hg',[(0,yb-.010,1.058),(-.030,yb-.010,1.058+s*.036),(.030,yb-.010,1.058+s*.036)],[(0,1,2)] if s>0 else [(0,2,1)],red,False)
for i,xx in enumerate((-.205,-.145,.145,.205)): box('pouch',(xx,-.155+abs(xx)*.28 if abs(xx)>.18 else -.182,1.058+.25*xx*xx),(.024,.022,.034),dk,.008,(0,0,-20 if xx<0 else 20)); box('clip',(xx,(-.155+abs(xx)*.28 if abs(xx)>.18 else -.182)-.023,1.062+.25*xx*xx),(.009,.004,.011),st,.002,(0,0,-20 if xx<0 else 20))
head_shadow((0,-.02,2.36),(.34,.36,.42)); main('widow',(-1,1,-.04,2.16))
