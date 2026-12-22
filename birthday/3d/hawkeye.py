from lib import *
BLK,PUR,DPU,GRY,LEA=(.014,.013,.018),(.085,.022,.17),(.035,.012,.075),(.045,.045,.055),(.055,.030,.020); SK=(.42,.235,.165)
P0=torso(.98)+legs(1.02,1.06,.03)+arm('L',(-.415,0,1.68),(-.60,.03,1.36),(-.62,-.20,1.08),1.06,hand=1.06,side=1,fk=(0,-1,-.15))+arm('R',(.415,0,1.68),(.64,.06,1.34),(.44,-.14,1.08),1.06,hand=1.0,side=-1)
V,T,N=sculpt(P0,(-.95,-.65,-.02),(.95,.45,2.12),VOX(),2,0.); p=Paint(V,N,P0); x,z,ax,q=p.x,p.z,p.ax,p.q; one=np.ones(len(V),F)
arms=p.part('Lup','Lbic','Lfo','Lh','Rup','Rbic','Rfo','Rh'); legm=p.part('Lthigh','Lquad','Lshin','Lcalf','Lknee','Lfoot','Rthigh','Rquad','Rshin','Rcalf','Rknee','Rfoot'); tor=~arms&~legm; fr=N[:,1]<.3
p.set(one,BLK,0,.46,(.2,.8,0))
def pan(pts,h,c,rou=.42,fx=(0,.9,.05),m=tor,st=True):
    d=poly(q,pts); p.set((d<0)&m,c,0,rou,fx); p.add(plate(d,h,.008),m*1.); p.seam(d,.006,.009,m*1.)
    if st: p.stitch(d+.014,z+x*.6,m*1.,off=0.,r=.003)
pan([(.03,1.87),(.11,1.885),(.25,1.80),(.29,1.70),(.22,1.55),(.03,1.50)],.014,DPU); pan([(.03,1.48),(.21,1.53),(.245,1.42),(.16,1.30),(.03,1.27)],.012,BLK,.38)
pan([(.27,1.77),(.35,1.70),(.355,1.52),(.30,1.36),(.215,1.18),(.18,1.20),(.262,1.42),(.24,1.55),(.305,1.70)],.018,PUR,.36); pan([(.03,1.25),(.15,1.28),(.185,1.12),(.03,1.10)],.010,DPU,.45,(1,0,0))
for i in range(4): d=np.abs(z-(1.44-.045*i)-.28*(ax-.1))-.012; k=(d<0)&tor&fr&(ax>.06)&(ax<.20); p.set(k*1.,GRY,0,.45,(1,0,0)); p.add(plate(d,.007,.004),(tor&fr&(ax>.06)&(ax<.20))*1.)
p.seam(x-.0,.010,.012,(tor&fr&(z>1.08))*1.); k=(np.abs(x)<.0115)&tor&fr&(z>1.09)&(z<1.90); p.set(k*1.,(.40,.41,.45),1,.3); p.add(.006*k*(np.abs(np.modf(z/.018)[0]-.5)<.27))
pan([(.03,.99),(.20,1.02),(.215,.95),(.11,.86),(.03,.85)],.008,DPU,.5,(1,0,0))
d=pline(p.qx,[(-.36,1.79),(-.10,1.56),(.22,1.20)])-.026; k=(d<0)&tor&fr; p.set(k*1.,LEA,0,.4,(0,1,0)); p.add(plate(d,.022,.006),(tor&fr)*1.); p.seam(d,.006,.009,(tor&fr)*1.); p.stitch(d+.009,x*1.4,(tor&fr)*1.,off=0.,r=.003)
for s,n in((-1,'L'),(1,'R')):
    t,a,Lg=p.limb(n+'up'); m=p.part(n+'up',n+'bic'); dl=p.part(n+'delt'); sk=m&(t>.34); p.set(sk*1.,SK,0,.46,(0,.28,0)); d=(t-.34)*Lg; p.set((d<0)&(m|dl),DPU,0,.42,(0,.9,.05)); p.add(plate(d,.014,.007),(m|dl)*1.); p.seam(d,.006,.010,(m|dl)*1.); p.stitch(d+.013,a*.6,(m|dl)*1.,off=0.,r=.003)
    p.seam(z-1.70+.3*(ax-.41),.006,.009,dl*1.); straps(p,n+'up',(.72,),.016,BLK,m,.4,.010)
    t,a,Lg=p.limb(n+'fo'); m=p.part(n+'fo',n+'fob'); p.set(m*1.,SK,0,.46,(0,.28,0)); d=np.abs(t-.62)-.33; p.set((d<0)&m,BLK if n=='R' else DPU,0,.38,(0,.95,.1)); p.add(plate(d*Lg,.018,.007),m*1.); p.seam(d*Lg,.006,.011,m*1.); straps(p,n+'fo',(.40,.62,.84),.012,LEA,m&(d<0),.4,.010); p.seam(np.abs(a)*.4,.006,.008,(m&(d<0))*1.)
    m=p.part(n+'h'); p.set(m*1.,BLK,0,.4,(0,.8,.1)); fin=p.part(n+'hfin2',n+'hfin3',n+'hknu2',n+'hknu3'); p.set(fin*1.,SK,0,.46,(0,.2,0)); p.set(p.part(n+'hknu0',n+'hknu1')*1.,GRY,0,.4)
    t,a,Lg=p.limb(n+'thigh'); a=a*s; m=p.part(n+'thigh',n+'quad'); p.set(m*1.,BLK,0,.6,(1,0,0)); p.seam((np.abs(a)-.15)*.6,.006,.008,m*1.); p.stitch((np.abs(a)-.15)*.6-.013,t*Lg,m*1.,off=0.,r=.003)
    d=np.maximum(np.abs(a-.02)-.09,np.abs(t-.60)-.22)*.55; p.set((d<0)&m,GRY,0,.55,(1,0,0)); p.add(plate(d,.010,.006),m*1.); p.seam(d,.006,.008,m*1.); 
    if n=='R': straps(p,n+'thigh',(.34,.50),.016,LEA,m)
    kk=(p.dist(n+'knee')<.007)&(p.y<-.03); p.set(kk*1.,DPU,0,.36,(0,.8,.2)); p.add(.018*kk); p.seam(p.dist(n+'knee')-.010,.007,.011,(p.y<-.02)*1.); p.seam(z-.545,.006,.008,kk*1.)
    t,a,Lg=p.limb(n+'shin'); m=p.part(n+'shin',n+'calf'); b=m&(t>.18); p.set(b*1.,(.020,.017,.018),0,.36,(0,1,.1)); d=(.18-t)*Lg; p.add(plate(d,.018,.007),m*1.); p.seam(d,.006,.011,m*1.); p.stitch(d+.014,a*.6,b*1.,off=0.,r=.003); straps(p,n+'shin',(.34,.56,.78),.013,LEA,b,.4,.010); dd=np.maximum(np.abs(a)-.05,.2-t)*.5; p.seam((np.abs(a)-.06)*.5,.005,.008,b*1.)
    f_=p.part(n+'foot'); p.set(f_*1.,(.020,.017,.018),0,.34,(0,1,.1)); p.set((f_&(z<.038))*1.,(.008,.008,.008),0,.75,(0,0,0)); p.seam(z-.039,.006,.009,f_*1.); p.seam(p.y+.12,.007,.009,f_*1.)
p.set((p.part('neck')&(z>1.90))*1.,SK,0,.46,(0,.25,0)); d=1.885-z+.22*ax; p.set((d<0)&tor&(z<1.95),PUR,0,.38,(0,.9,.1)); dn=np.maximum(d,z-1.95); p.add(plate(dn,.020,.006),tor*1.); p.seam(dn,.006,.010,tor*1.)
belt(p,1.045,.032,LEA,.38,~arms,.22,.024)
emit_body('body',p,T); st=mat('steel',(.50,.52,.56),1,.24,noise=14); lea=mat('lea',LEA,0,.42,coat=.25,noise=50); blk=mat('blk',(.014,.014,.017),.2,.28,coat=.6); pur=mat('pur',(.10,.018,.24),.7,.25,coat=.6); strg=mat('strg',(.75,.77,.82),0,.35)
box('bk',(0,-.212,1.045),(.046,.014,.034),st,.007); box('bk2',(0,-.226,1.045),(.028,.006,.018),blk,.003)
for xx in(-.20,-.135,.135,.20): r=22*(1 if xx>0 else -1)*(abs(xx)>.18); yy=-.150 if abs(xx)>.18 else -.180; box('pouch',(xx,yy,1.04+.22*xx*xx),(.027,.026,.042),lea,.009,(0,0,r)); box('flap',(xx,yy-.02,1.062+.22*xx*xx),(.029,.013,.017),lea,.005,(0,0,r))
box('buck',(-.17,-.238,1.625),(.030,.010,.034),st,.005,(0,42,0))
# лук вертикально в опущенной руке
c=p.prims['Lhpalm'].c+v(.0,-.052,0); 
def bow(t): a=abs(t); s=1 if t>0 else -1; return v(c[0]-.02-.02*math.cos(a*3)+.155*a**1.6-.10*max(0,a-.80)*2.2,c[1]-.02+.0*a,c[2]+s*(.86*a))
for s in(-1,1):
    tube('limb',[tuple(bow(s*t)) for t in np.linspace(.10,1,12)],[.024,.026,.024,.022,.020,.018,.016,.014,.013,.012,.011,.009],blk)
    tube('acc',[tuple(bow(s*t)+v(-.012,-.014,0)) for t in np.linspace(.16,.78,8)],[.008,.011,.011,.010,.009,.008,.007,.004],pur)
    for t in(.13,.34,.58,.93): b1=bow(s*t); lathe('rg',[(.024-.010*t,-.008),(.031-.012*t,-.006),(.031-.012*t,.006),(.024-.010*t,.008)],st,tuple(b1),(0,s*math.degrees(math.atan2(*(bow(s*(t+.02))-b1)[[0,2]]*v(1,1)*s)),0),40)
tube('grip',[tuple(bow(t)) for t in(-.12,-.05,.05,.12)],.028,lea); e1,e2=bow(.985),bow(-.985); tube('string',[tuple(e1),tuple(e1*.67+e2*.33),tuple(e1*.33+e2*.67),tuple(e2)],.0035,strg)
# колчан и стрелы за правым плечом
b0,b1=v(.20,.30,1.35),v(.52,.30,1.98); dq=nrm(b1-b0); tube('quiv',[tuple(b0+(b1-b0)*t) for t in(0,.3,.7,1)],.085,lea); lathe('qr',[(.082,-.02),(.095,-.016),(.095,.016),(.082,.02)],st,tuple(b1-dq*.02),(0,math.degrees(math.atan2(dq[0],dq[2])),0),64)
for i,(ox,oy) in enumerate(((-.045,0),(0,-.045),(.04,.0),(.005,.03),(-.02,-.03),(.035,-.04))):
    g=nrm(np.cross(dq,v(0,1,0))); o=b1+g*ox+v(0,oy,0); L=.16+.035*(i%3); tube('ar',[tuple(o-dq*.05),tuple(o+dq*L*.4),tuple(o+dq*L*.7),tuple(o+dq*L)],.0055,blk)
    for k in range(3):
        an=k*2.094+i; w=g*math.cos(an)+v(0,1,0)*math.sin(an); a0=o+dq*(L-.10); mesh('fl',[a0,a0+w*.026+dq*.02,a0+w*.026+dq*.085,a0+dq*.095],[(0,1,2,3)],pur,False)
    lathe('nk',[(0,.012),(.007,.010),(.007,-.01)],st,tuple(o+dq*L),(0,math.degrees(math.atan2(dq[0],dq[2])),0),16)
head_shadow((0,-.02,2.36),(.34,.36,.42)); main('hawkeye',(-1,1,-.04,2.42))
