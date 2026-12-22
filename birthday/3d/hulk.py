from lib import *
GRN,DGR,LGR=(.058,.140,.030),(.020,.062,.016),(.115,.205,.055)
M=.040
P0=[EL('rib',(0,.02,1.62),(.50,.32,.42),.05),EL('belly',(0,-.04,1.18),(.33,.23,.34),.10),EL('pelvis',(0,.01,.88),(.34,.24,.20),.08),RC('neck',(0,.03,1.98),(0,-.05,2.24),.20,.17,.07),EL('chestc',(0,-.20,1.72),(.10,.12,.22),.06)]
for s,n in((-1,'L'),(1,'R')):
    P0+=[EL(n+'lat',(s*.42,.05,1.50),(.17,.20,.34),.05,(0,s*10,0)),EL(n+'pec',(s*.235,-.215,1.745),(.265,.155,.180),M,(0,s*-8,0)),EL(n+'pecl',(s*.20,-.235,1.665),(.20,.12,.105),.05),RC(n+'trap',(s*.10,.06,2.22),(s*.52,.03,1.98),.155,.125,.05),
         EL(n+'delt',(s*.665,-.02,1.86),(.205,.215,.245),M,(0,s*18,0)),EL(n+'deltf',(s*.575,-.135,1.83),(.105,.115,.20),M,(0,s*26,0)),EL(n+'deltb',(s*.76,.02,1.80),(.115,.15,.20),M,(0,s*22,0)),
         RC(n+'cla',(s*.07,-.15,1.925),(s*.40,-.10,1.985),.040,.034,.09)]
    for i,(zz,w,h) in enumerate(((1.47,.095,.068),(1.335,.100,.070),(1.195,.098,.070),(1.03,.085,.10))): P0.append(RB(f'{n}ab{i}',(s*(.090-.004*i),-.222+.012*i,zz),(w*.86,.062,h*.86),.040,.030,(0,s*(5-3*i),s*-10)))
    for i in range(4): P0.append(EL(f'{n}ser{i}',(s*(.375-.022*i),-.165+.012*i,1.50-.095*i),(.082,.060,.040),.022,(0,s*-32,0)))
    P0+=[EL(n+'obl',(s*.275,-.10,1.10),(.10,.13,.20),.04)]
    # руки: свободно опущены, локти наружу, кулаки вперёд
    S,E_,W=v(s*.70,0,1.80),v(s*.93,.05,1.30),v(s*.80,-.34,.96); f=nrm(W-E_); mid=(S+E_)/2
    P0+=[RC(n+'up',S,E_,.165,.125,.05),EL(n+'bic',mid+v(s*-.045,-.095,.0),(.125,.120,.215),M,(0,s*-26,0)),EL(n+'tri',mid+v(s*.085,.03,.03),(.115,.14,.235),M,(0,s*-26,0)),
         RC(n+'fo',E_,W,.140,.090,.05),EL(n+'fob',E_+(W-E_)*.26+v(s*.045,-.03,.035),(.110,.125,.165),M,(30,0,s*8)),EL(n+'foi',E_+(W-E_)*.30+v(s*-.06,-.05,-.01),(.090,.115,.165),M,(30,0,s*-8))]
    P0+=fist(n+'h',W+f*.13,f,2.05,s*-1)
    hip,kn,an=v(s*.21,.0,.84),v(s*.33,-.06,.42),v(s*.36,.03,.10)
    P0+=[RC(n+'thigh',hip,kn,.215,.145,.05),EL(n+'quad',(s*.30,-.13,.64),(.135,.12,.20),M),EL(n+'vm',(s*.235,-.13,.52),(.075,.08,.10),M),RC(n+'shin',kn,an,.135,.095,.05),EL(n+'calf',(s*.40,.05,.30),(.105,.12,.15),M),EL(n+'calfi',(s*.30,.04,.30),(.08,.11,.14),M),EL(n+'knee',(s*.33,-.17,.43),(.075,.06,.08),.03),RC(n+'foot',v(s*.36,.05,.075),v(s*.42,-.27,.055),.095,.085,.05)]
    for i in range(5): P0.append(EL(f'{n}toe{i}',(s*(.335+.043*i),-.365+.012*i,.040),(.028-.002*i,.045,.030),.012))
lo=sys.argv[1]=='lo'
V,T,N=sculpt(P0,(-1.3,-.85,-.02),(1.3,.55,2.36),.024 if lo else .018,2,0.); p=Paint(V,N,P0); x,z,ax,q=p.x,p.z,p.ax,p.q; one=np.ones(len(V),F)
def noise(P,f,seed=0):                                   # дешёвый гладкий шум
    r=np.random.default_rng(seed); o=np.zeros(len(P),F)
    for i in range(7): k=nrm(r.normal(size=3))*f*r.uniform(.6,1.5); o+=np.sin(P@k.astype(F)+r.uniform(0,6.28)+1.3*np.sin(P@(k[[1,2,0]]*.7).astype(F)))
    return o/7
n1,n2=noise(V,7,1),noise(V,24,2); p.set(one,GRN,0,.47,(0,.75,.10)); p.set(sm(.05,.5,n1)*.55,LGR); p.set(sm(.05,.5,-n1)*.5,DGR); p.col*=(1+.22*n2)[:,None]; n3=noise(V,70,3); p.h+=np.asarray(.0016*n3,F); p.col*=(1+.10*n3)[:,None]
# борозды между мышцами: где два объёма почти равны
srt=np.partition(p.E,1,axis=1)[:,:2]; gap=srt[:,1]-srt[:,0]; hands=p.part('Lh','Rh','Ltoe','Rtoe'); cre=(1-sm(.0,.020,gap))*(srt[:,0]>-.03); p.h-=np.asarray(.010*cre*~hands,F); p.occ=np.maximum(p.occ,.62*cre)
# волокна мышц и вены
for nme in('Ldelt','Rdelt','Ltri','Rtri','Lbic','Rbic','Lquad','Rquad','Lfob','Rfob'):
    m=p.part(nme); c=p.prims[nme].c; r=V-c; an=np.arctan2(r[:,0],r[:,2]+.45); p.h+=np.asarray(.0026*np.sin(an*50+4*n1+2*n2)*sm(-.5,.3,n1)*m,F)
for nme in('Lpec','Rpec'): m=p.part(nme); s=-1 if nme[0]=='L' else 1; an=np.arctan2(z-1.80,s*x-.60); p.h+=np.asarray(.0016*np.sin(an*44+4*n1+2*n2)*m*sm(-.4,.4,n1),F)
def vein(pts,w=.0085,h=.011):
    pts=[np.array(a,F) for a in pts]; d=np.full(len(V),9.,F); m=V[:,1]<.12
    for a,b in zip(pts[:-1],pts[1:]): d[m]=np.minimum(d[m],seg(p.qx[m]+.012*np.stack([noise(V[m],26,5),noise(V[m],26,6)],1),a,b))
    k=1-sm(0,w*1.6,d); p.h+=np.asarray(h*k,F); p.set(k*.5,(.06,.17,.05))
for s in(-1,1):
    vein([(s*.62,1.72),(s*.70,1.58),(s*.78,1.45),(s*.87,1.34)]); vein([(s*.70,1.58),(s*.77,1.60),(s*.86,1.52)],.006,.008); vein([(s*.90,1.24),(s*.88,1.14),(s*.80,1.06),(s*.80,.97)]); vein([(s*.88,1.14),(s*.94,1.08),(s*.90,1.0)],.006,.008); vein([(s*.30,1.86),(s*.36,1.74),(s*.47,1.66)],.006,.007); vein([(s*.14,2.12),(s*.20,2.0),(s*.32,1.95)],.007,.008); vein([(s*.20,1.02),(s*.16,1.10),(s*.20,1.2)],.005,.006)
# штаны: рваная ткань
hem=.50+.055*np.sin(x*31)+.035*np.sin(x*77+1)+.02*np.sin(p.y*60); legsm=p.part('Lthigh','Lquad','Lvm','Rthigh','Rquad','Rvm','pelvis','Lknee','Rknee','belly','Lobl','Robl','Lab3','Rab3','Lshin','Rshin'); up=.965+.16*ax**2; d=np.maximum(hem-z,z-up); m=legsm|(z<1.0)&~p.part('Lh','Rh','Lfo','Rfo')
k=(d<0)&m; p.h*=np.where(k,.15,1); p.set(k*1.,(.050,.022,.105),0,.82,(1,0,0)); p.add(plate(d,.030,.010),m*1.); p.occ=np.where(k,0,p.occ); w=np.sin(z*46+6*np.sin(ax*7)+3*n1)*sm(.02,.12,-d); p.h+=np.asarray(.008*w*k,F); p.col=np.where(k[:,None],p.col*(1+.35*w[:,None]*.6),p.col); p.set(k*sm(.1,.6,n2)*.5,(.09,.05,.16)); p.seam(d,.008,.012,m*1.)
p.seam(ax-.0,.007,.012,(k&(p.y<0))*1.); d2=np.abs(z-(up-.032))-.026; k2=(d2<0)&m; p.set(k2*1.,(.040,.018,.085),0,.8,(1,0,0)); p.add(plate(d2,.012,.006),k*1.); p.seam(d2,.005,.008,k*1.); p.stitch(np.abs(z-(up-.032))-.018,x,k2*1.,off=0.,r=.004)
nl=p.part('Ltoe','Rtoe')&(N[:,2]>.35)&(p.y<-.375); p.set(nl*1.,(.30,.36,.20),0,.3)
emit_body('body',p,T); b=bpy.data.materials['body'].node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Radius'].default_value=(.4,.9,.25); b.inputs['Subsurface Scale'].default_value=.03
head_shadow((0,-.10,2.60),(.44,.44,.50)); main('hulk',(-1.24,1.24,-.04,2.34),520,1200,40,rim=1.1)
