from lib import *
# праздничный колпак: конус из фольги, спиральные полосы и звёзды, мишура по краю, помпон
R,Hh=.285,.66; nu,nv=900,520; U,W=np.meshgrid(np.linspace(0,1,nu,endpoint=False),np.linspace(0,1,nv)); a=U*2*np.pi; r=R*(1-W)+.012*W
crn=.0022*np.sin(a*9+W*14)+.0016*np.sin(a*23-W*31)*(1-W); r=r+crn*(1-W*.6)
V=np.stack([r*np.cos(a),r*np.sin(a),W*Hh],-1).reshape(-1,3).astype(F); I=np.arange(nu*nv).reshape(nv,nu); J=np.roll(I,-1,1); T=np.stack([I[:-1],J[:-1],J[1:],I[1:]],-1).reshape(-1,4)
u,w=U.ravel().astype(F),W.ravel().astype(F); n=len(V)
band=np.modf(u*2+w*2.6+10)[0]; m=(band<.5).astype(F); edge=np.minimum(np.abs(band-.5),np.minimum(band,1-band))
RED,GOLD,WHT=np.array((.42,.006,.018),F),np.array((.95,.52,.10),F),np.array((.85,.84,.80),F)
col=mix(RED[None].repeat(n,0),GOLD[None].repeat(n,0),1-m); rou=np.full(n,.24,F); met=np.full(n,.95,F)
col=mix(col,WHT[None].repeat(n,0),(edge<.022).astype(F)); met=np.where(edge<.022,.15,met).astype(F)
# звёзды на красной полосе
for k in range(-6,16):
    for t in np.arange(.07,.86,.155):
        uc=(.25+k*.5-t*2.6)/2; 
        if not -.02<=uc%1<=1.02: continue
        du=(u-uc+.5)%1-.5; rr=R*(1-t); x_=du*2*np.pi*rr; y_=(w-t)*Hh; an=np.arctan2(x_,y_); q=np.hypot(x_,y_); s=.030*(1-t*.45); lim=s*(.42+.58*np.abs(1-np.abs(((an/(2*np.pi)*5)%1)*2-1)*1.)); inside=(q<lim)&(np.abs(k%2)<9)
        col[inside]=GOLD*1.15; met[inside]=1; rou[inside]=.18
o=mesh('cone',V,T,body_mat()); attr(o,'col',col); attr(o,'pbr',np.stack([met,rou,np.zeros(n,F)],1)); attr(o,'fx',np.stack([np.zeros(n),np.zeros(n),np.full(n,.8)],1))
# мишура: тысячи узких лент фольги
def tinsel(name,base,nrmv,L,wd,mt,seed):
    g=np.random.default_rng(seed); k=len(base); d=nrmv+g.normal(size=(k,3))*.55; d/=np.linalg.norm(d,axis=1,keepdims=True); s=np.cross(d,g.normal(size=(k,3))); s/=np.linalg.norm(s,axis=1,keepdims=True); ln=L*g.uniform(.6,1.15,(k,1)); bend=g.normal(size=(k,3))*.22+np.array([0,0,-.16])
    P=[]; 
    for t in(0,.35,.7,1.): c=base+d*ln*t+bend*ln*t*t; P+=[c-s*wd*(1-.55*t),c+s*wd*(1-.55*t)]
    V=np.stack(P,1).reshape(-1,3); b=np.arange(k)[:,None]*8; T=np.concatenate([b+np.array([i,i+1,i+3,i+2]) for i in(0,2,4)]); return mesh(name,V,T,mt,False)
gold=mat('tg',(1.0,.62,.17),1,.24); red=mat('tr',(.62,.012,.03),1,.26); g=np.random.default_rng(5)
A=g.uniform(0,2*np.pi,5200); B_=g.uniform(0,2*np.pi,5200); c=np.stack([np.cos(A),np.sin(A),0*A],1); nn=c*np.cos(B_)[:,None]+np.array([0,0,1.])*np.sin(B_)[:,None]; base=c*(R+.004)+nn*.012+np.array([0,0,.008]); tinsel('trim',base,nn,.050,.0021,gold,1)
nn=g.normal(size=(3600,3)); nn/=np.linalg.norm(nn,axis=1,keepdims=True); top=np.array([0,0,Hh+.012]); half=g.random(3600)<.72; tinsel('pg',top+nn[half]*.012,nn[half],.098,.0022,gold,2); tinsel('pr',top+nn[~half]*.012,nn[~half],.096,.0024,red,3)
for ob in list(bpy.data.objects):
    if ob.type=='MESH': ob.rotation_euler=(math.radians(17),0,0)      # чуть наклонён к зрителю: край ложится дугой
main('hat',(-.40,.40,-.17,.80),420,800,64,env=.34)
