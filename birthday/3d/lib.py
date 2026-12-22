"""Мини-скульптор: SDF -> сетка -> покраска/рельеф по вершинам -> Cycles.  x вправо, z вверх, камера смотрит вдоль +y."""
# Рендер одной фигуры: python ironman.py hi /полный/путь/ironman.png  (нужны bpy, scikit-image, scipy; hi — чистовой, lo — черновик)
import numpy as np, bpy, math, sys, time
from skimage.measure import marching_cubes
F=np.float32
def v(*a): return np.array(a,F)
def nrm(a): a=np.asarray(a,F); return a/np.linalg.norm(a)
def sm(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
def mix(a,b,t):
    t=np.asarray(t,F)
    if np.ndim(a)>=1 or np.ndim(b)>=1:
        if np.ndim(t)==1 and (np.shape(a)[-1:]==(3,) or np.shape(b)[-1:]==(3,)): t=t[:,None]
    return np.asarray(a,F)*(1-t)+np.asarray(b,F)*t

# ---------- примитивы ----------
class RC:   # округлый конус (конечность)
    def __init__(s,n,a,b,r1,r2,k=.05): s.n,s.a,s.b,s.r1,s.r2,s.k=n,v(*a),v(*b),r1,r2,k
    def t(s,p): ab=s.b-s.a; return np.clip(((p-s.a)@ab)/(ab@ab),0,1)
    def d(s,p):
        t=s.t(p); q=p-s.a-t[:,None]*(s.b-s.a); return np.sqrt((q*q).sum(1))-(s.r1+(s.r2-s.r1)*t)
class EL:   # эллипсоид
    def __init__(s,n,c,r,k=.05,rot=None): s.n,s.c,s.r,s.k,s.R=n,v(*c),v(*r),k,rotm(rot)
    def d(s,p):
        q=(p-s.c)@s.R; a=q/s.r; k0=np.sqrt((a*a).sum(1)); b=a/s.r; k1=np.sqrt((b*b).sum(1))+1e-6; return k0*(k0-1)/k1
class RB:   # скруглённый ящик
    def __init__(s,n,c,h,r,k=.02,rot=None): s.n,s.c,s.h,s.r,s.k,s.R=n,v(*c),v(*h),r,k,rotm(rot)
    def d(s,p):
        q=np.abs((p-s.c)@s.R)-(s.h-s.r); o=np.maximum(q,0); return np.sqrt((o*o).sum(1))+np.minimum(q.max(1),0)-s.r
def rotm(r):
    if r is None: return np.eye(3,dtype=F)
    x,y,z=[math.radians(a) for a in r]; cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    return (np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])).astype(F)
def field(prims,p,each=False):
    d=None; E=[]
    for q in prims:
        e=q.d(p).astype(F)
        if each: E.append(e)
        if d is None: d=e
        else:
            h=np.maximum(q.k-np.abs(d-e),0)/q.k; d=np.minimum(d,e)-h*h*q.k*.25
    return (d,np.stack(E,1)) if each else d

def sculpt(prims,lo,hi,vox=.016,sub=2,flat_z=None):
    import hashlib,os
    if sys.argv[1]=='lo': sub=1
    key=hashlib.md5(repr([(type(q).__name__,sorted((k,np.round(np.asarray(w,float),5).tolist() if k!='n' else w) for k,w in q.__dict__.items())) for q in prims]+[lo,hi,vox,sub,flat_z]).encode()).hexdigest()[:12]
    fn=f'cache_{key}.npz'
    if os.path.exists(fn): z=np.load(fn); return z['V'],z['T'],z['N']
    V,T,N=_sculpt(prims,lo,hi,vox,sub,flat_z); np.savez(fn,V=V,T=T,N=N); return V,T,N
def _sculpt(prims,lo,hi,vox,sub,flat_z):
    lo,hi=v(*lo),v(*hi); n=np.ceil((hi-lo)/vox).astype(int)+1
    ax=[lo[i]+vox*np.arange(n[i],dtype=F) for i in range(3)]
    vol=np.empty(n,F)
    yz=np.stack(np.meshgrid(ax[1],ax[2],indexing='ij'),-1).reshape(-1,2)
    for i0 in range(0,n[0],24):
        xs=ax[0][i0:i0+24]; p=np.empty((len(xs)*len(yz),3),F); p[:,0]=np.repeat(xs,len(yz)); p[:,1:]=np.tile(yz,(len(xs),1))
        d=field(prims,p)
        if flat_z is not None: d=np.maximum(d,flat_z-p[:,2])
        vol[i0:i0+24]=d.reshape(len(xs),n[1],n[2])
    V,T,_,_=marching_cubes(vol,0,spacing=(vox,)*3); V=(V+lo).astype(F); T=T[:,::-1].astype(np.int64)
    for _ in range(sub):
        e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); key=e[:,0]*len(V)+e[:,1]
        u,inv=np.unique(key,return_inverse=True); a,b=u//len(V),u%len(V); m=len(T); i=inv.reshape(3,m)+len(V)
        V=np.concatenate([V,(V[a]+V[b])/2]); T=np.concatenate([np.stack([T[:,0],i[0],i[2]],1),np.stack([i[0],T[:,1],i[1]],1),np.stack([i[2],i[1],T[:,2]],1),np.stack([i[0],i[1],i[2]],1)])
    def f(p):
        d=field(prims,p); return np.maximum(d,flat_z-p[:,2]) if flat_z is not None else d
    for it in range(2):
        d,g=f(V),grad(f,V); V=V-np.clip(d,-vox,vox)[:,None]*g
    return V,T,grad(f,V)
def grad(f,p,e=.004):
    g=np.empty_like(p)
    for i in range(3): o=np.zeros(3,F); o[i]=e; g[:,i]=f(p+o)-f(p-o)
    return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)

# ---------- линии и области в проекции спереди ----------
def seg(q,a,b):
    a,b=np.asarray(a,F),np.asarray(b,F); ab=b-a; t=np.clip(((q-a)@ab)/(ab@ab+1e-12),0,1); r=q-a-t[:,None]*ab; return np.sqrt((r*r).sum(1))
def pline(q,pts): return np.min(np.stack([seg(q,pts[i],pts[i+1]) for i in range(len(pts)-1)]),0)
def poly(q,pts):                      # <0 внутри
    d=pline(q,list(pts)+[pts[0]]); ins=np.zeros(len(q),bool)
    for i in range(len(pts)):
        (x1,y1),(x2,y2)=pts[i],pts[(i+1)%len(pts)]
        if y1==y2: continue
        c=((y1>q[:,1])!=(y2>q[:,1]))&(q[:,0]<(x2-x1)*(q[:,1]-y1)/(y2-y1)+x1); ins^=c
    return np.where(ins,-d,d)
def groove(d,w,dep): return -dep*(1-sm(w*.35,w,np.abs(d)))
def plate(sd,h,bev=.010): return h*(1-sm(-bev,0,sd))
def cells(a,b,na,nb,stag=.5):         # сетка панелей: расстояние до шва в долях ячейки, номер ячейки
    r=np.floor(b*nb); u=a*na+stag*(r%2); f=np.abs(u-np.round(u)); g=np.abs(b*nb-np.round(b*nb)); return f/na,g/nb,np.floor(u)*17.3+r*5.1
def hash1(i): return np.modf(np.abs(np.sin(i*12.9898)*43758.547))[0].astype(F)

class Paint:
    def __init__(s,V,N,prims):
        s.V,s.N=V,N; n=len(V); s.col=np.zeros((n,3),F); s.met=np.zeros(n,F); s.rou=np.full(n,.5,F); s.fx=np.zeros((n,3),F); s.em=np.zeros(n,F); s.h=np.zeros(n,F); s.occ=np.zeros(n,F)
        _,E=field(prims,V,True); s.names=[p.n for p in prims]; s.E=E; s.prims={p.n:p for p in prims}
        s.x,s.y,s.z=V.T; s.ax=np.abs(s.x); s.q=np.stack([s.ax,s.z],1); s.qx=np.stack([s.x,s.z],1); s.front=s.N[:,1]<.25
        s.own=np.argmin(E,1)
    def part(s,*pre): ids=[i for i,n in enumerate(s.names) if any(n.startswith(p) for p in pre)]; return np.isin(s.own,ids)
    def dist(s,*pre): return s.E[:,[i for i,n in enumerate(s.names) if any(n.startswith(p) for p in pre)]].min(1)
    def limb(s,name):                # t вдоль конечности (не обрезано), a — угол вокруг: 0 спереди, ±.5 сзади
        p=s.prims[name]; ab=p.b-p.a; L=np.linalg.norm(ab); w=ab/L; r=s.V-p.a; t=(r@w)/L
        f=v(0,-1,0)-w*(v(0,-1,0)@w); f/=np.linalg.norm(f); g=np.cross(w,f); return t,(np.arctan2(r@g,r@f)/(2*np.pi)).astype(F),L
    def set(s,m,col=None,met=None,rou=None,fx=None,em=None):
        m=np.asarray(m,F)
        if col is not None: s.col=mix(s.col,np.asarray(col,F),m)
        for k,val in(('met',met),('rou',rou),('em',em)):
            if val is not None: setattr(s,k,getattr(s,k)*(1-m)+np.asarray(val,F)*m)
        if fx is not None: s.fx=mix(s.fx,np.asarray(fx,F),m)
    def add(s,h,m=1.): s.h+=np.asarray(h*m,F)
    def seam(s,d,w=.007,dep=.006,m=1.):          # шов: канавка + темнее
        g=(1-sm(w*.35,w,np.abs(d)))*m; s.h-=dep*g; s.occ=np.maximum(s.occ,g)
    def stitch(s,d,along,m=1.,pitch=.022,off=.012,r=.0035):
        k=(1-sm(r*.5,r,np.abs(np.abs(d)-off)))*(np.abs(np.modf(np.abs(along)/pitch)[0]-.5)<.32)*m; s.h+=.0035*k; s.col=mix(s.col,s.col*1.9+.03,k*.8)
    def finish(s):
        s.col=s.col*(1-.82*s.occ[:,None]); s.rou=np.clip(s.rou+.25*s.occ,.05,1); return s.V+s.N*s.h[:,None]

# ---------- Blender ----------
for _o in list(bpy.data.objects): bpy.data.objects.remove(_o)   # стартовый куб, лампа и камера
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def body_mat():
    m=bpy.data.materials.get('body')
    if m: return m
    m=bpy.data.materials.new('body'); m.use_nodes=True; T=m.node_tree; N,L=T.nodes,T.links; B=N['Principled BSDF']
    def at(n): a=N.new('ShaderNodeAttribute'); a.attribute_name=n; return a
    c,p,x=at('col'),at('pbr'),at('fx'); sp=N.new('ShaderNodeSeparateColor'); L.new(p.outputs['Color'],sp.inputs[0]); sx=N.new('ShaderNodeSeparateColor'); L.new(x.outputs['Color'],sx.inputs[0])
    tc=N.new('ShaderNodeTexCoord')
    def math_(op,a,b):
        k=N.new('ShaderNodeMath'); k.operation=op
        for i,q in enumerate((a,b)):
            if hasattr(q,'links'): L.new(q,k.inputs[i])
            else: k.inputs[i].default_value=q
        return k.outputs[0]
    # ткань: мелкое плетение; кожа: вороной; металл: царапины/неровный блеск
    def wave(rx,rz):
        mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,math.radians(rx),0); L.new(tc.outputs['Object'],mp.inputs[0]); w=N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value=rz; w.inputs['Distortion'].default_value=.3; L.new(mp.outputs[0],w.inputs[0]); return w.outputs['Fac']
    fab=math_('MULTIPLY',wave(45,34),wave(-45,34))
    vo=N.new('ShaderNodeTexVoronoi'); vo.feature='DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value=78; L.new(tc.outputs['Object'],vo.inputs[0])
    lea=math_('MINIMUM',vo.outputs['Distance'],.12)
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=9; ns.inputs['Detail'].default_value=9; ns.inputs['Roughness'].default_value=.65; L.new(tc.outputs['Object'],ns.inputs[0])
    h=math_('ADD',math_('MULTIPLY',fab,math_('MULTIPLY',sx.outputs[0],.0022)),math_('MULTIPLY',lea,math_('MULTIPLY',sx.outputs[1],.009)))
    h=math_('ADD',h,math_('MULTIPLY',ns.outputs[0],math_('MULTIPLY',sx.outputs[2],.004)))
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=1; L.new(h,bp.inputs['Height']); L.new(bp.outputs[0],B.inputs['Normal'])
    L.new(c.outputs['Color'],B.inputs['Base Color']); L.new(sp.outputs[0],B.inputs['Metallic'])
    r=math_('ADD',sp.outputs[1],math_('MULTIPLY',math_('SUBTRACT',ns.outputs[0],.5),.28)); cl=math_('MAXIMUM',r,.08); L.new(cl,B.inputs['Roughness'])
    L.new(c.outputs['Color'],B.inputs['Emission Color']); L.new(math_('MULTIPLY',sp.outputs[2],14.),B.inputs['Emission Strength'])
    B.inputs['Coat Weight'].default_value=0; L.new(math_('MULTIPLY',sx.outputs[2],.6),B.inputs['Coat Weight']); B.inputs['Coat Roughness'].default_value=.12
    return m
def mesh(name,V,T,mat=None,smooth=True):
    me=bpy.data.meshes.new(name); V=np.asarray(V,F); T=np.asarray(T)
    me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); k=T.shape[1]
    me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.ravel().astype(np.int32)); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,k,dtype=np.int32))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.full(len(T),smooth)); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def attr(o,name,rgb):
    a=o.data.attributes.new(name,'FLOAT_COLOR','POINT'); c=np.ones((len(rgb),4),F); c[:,:3]=rgb; a.data.foreach_set('color',c.ravel())
def emit_body(name,P,T):
    o=mesh(name,P.finish(),T,body_mat()); attr(o,'col',np.clip(P.col,0,None)); attr(o,'pbr',np.stack([P.met,P.rou,P.em],1)); attr(o,'fx',P.fx); return o
def mat(name,col,met=0,rou=.4,em=0,coat=0,noise=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; B=m.node_tree.nodes['Principled BSDF']; B.inputs['Base Color'].default_value=(*col,1); B.inputs['Metallic'].default_value=met; B.inputs['Roughness'].default_value=rou
    B.inputs['Coat Weight'].default_value=coat; B.inputs['Coat Roughness'].default_value=.1
    if em: B.inputs['Emission Color'].default_value=(*col,1); B.inputs['Emission Strength'].default_value=em
    if noise:
        N,L=m.node_tree.nodes,m.node_tree.links; ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=noise; ns.inputs['Detail'].default_value=8; tc=N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'],ns.inputs[0])
        mr=N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=max(.05,rou-.14); mr.inputs['To Max'].default_value=rou+.2; L.new(ns.outputs[0],mr.inputs[0]); L.new(mr.outputs[0],B.inputs['Roughness'])
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.01; L.new(ns.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],B.inputs['Normal'])
    return m
def lathe(name,prof,mt,loc=(0,0,0),rot=(0,0,0),n=96):   # тело вращения вокруг z, prof=[(r,z)...]
    a=np.linspace(0,2*np.pi,n,endpoint=False); pr=np.asarray(prof,F); V=np.stack([np.outer(pr[:,0],np.cos(a)),np.outer(pr[:,0],np.sin(a)),np.repeat(pr[:,1:2],n,1)],-1).reshape(-1,3)
    T=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(pr)-1) for j in range(n)]; o=mesh(name,V,np.array(T),mt); o.location=loc; o.rotation_euler=[math.radians(r) for r in rot]
    e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(38); return o
def tube(name,pts,r,mt,cyc=False,res=8):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=res; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4; s.use_cyclic_u=cyc; c.resolution_u=16
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=r[i] if hasattr(r,'__len__') else r
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); c.materials.append(mt); return o
def box(name,c,h,mt,bev=.01,rot=(0,0,0)):
    x,y,z=h; V=np.array([(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)],F); T=np.array([(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
    o=mesh(name,V,T,mt,False); o.location=c; o.rotation_euler=[math.radians(r) for r in rot]; b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; o.data.polygons.foreach_set('use_smooth',np.ones(6,bool)); w=o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def light(loc,to,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('l','AREA'); l.energy=power; l.color=col; l.shape='RECTANGLE'; l.size=size; l.size_y=sy or size; o=bpy.data.objects.new('l',l); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    from mathutils import Vector; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def head_shadow(c,r):    # невидимая «голова»: только тень на воротнике и груди
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=c); o=bpy.context.object; o.scale=r; o.visible_camera=False; o.visible_glossy=False; o.visible_diffuse=False; o.data.materials.append(mat('hs',(.02,.015,.012),0,.9)); return o
def render(path,x0,x1,z0,z1,px,spp=48,rim=1.,key=1.,rimcol=((.78,.88,1),(1,.93,.84)),env=.05):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=6; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03; s.render.threads_mode='AUTO'
    s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='AgX'
    try: s.view_settings.look='AgX - High Contrast'
    except Exception: pass
    W,H=x1-x0,z1-z0; cx,cz=(x0+x1)/2,(z0+z1)/2; D=11.
    cam=bpy.data.cameras.new('c'); cam.type='PERSP'; cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens=24*D/H; cam.clip_end=100; o=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(o); o.location=(cx,-D,cz); o.rotation_euler=(math.pi/2,0,0); s.camera=o
    s.render.resolution_y=px; s.render.resolution_x=round(px*W/H); s.render.resolution_percentage=100
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.55,.62,.75,1); bg.inputs[1].default_value=env
    k=H/2.4; c=(cx,0,z0+H*.55)
    light((cx-2.6*k,-3.4*k,z0+3.6*k),c,1.5*k,190*k*k*key,(1,.97,.93),2.2*k)          # ключ
    light((cx+3.0*k,-3.0*k,z0+1.4*k),c,1.0*k,62*k*k*key,(.8,.88,1),2.4*k)            # заполнение
    light((cx-2.3*k,2.2*k,z0+2.0*k),c,.5*k,230*k*k*rim,rimcol[0],2.8*k)             # контровые полосы
    light((cx+2.3*k,2.2*k,z0+2.0*k),c,.5*k,260*k*k*rim,rimcol[1],2.8*k)
    light((cx,1.2*k,z0+4.0*k),c,1.6*k,90*k*k*rim,(1,1,1),.6*k)
    light((cx,-4.5*k,z0+.2*k),c,2.5*k,26*k*k*key,(1,1,1),.4*k)
    s.render.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); print('render',path.split('/')[-1],round(time.time()-t,1),'s',flush=True)

# ---------- анатомия ----------
def fist(n,c,fwd,s=1.,side=1):
    """кулак: fwd — куда смотрит предплечье; костяшки к зрителю"""
    c=v(*c); w=nrm(fwd); f=nrm(v(0,-1,0)-w*(v(0,-1,0)@w)); g=np.cross(w,f); P=[EL(n+'palm',c,(.062*s,.062*s,.062*s),.02)]
    for i in range(4):
        a=c+f*.050*s+g*((i-1.5)*.029*s)
        P.append(RC(f'{n}fin{i}',a-w*.032*s,a+w*.034*s,.0185*s,.0175*s,.006))
        P.append(RC(f'{n}knu{i}',a+w*.036*s,a+w*.040*s-f*.05*s,.0185*s,.018*s,.006))
    P.append(RC(n+'th',c+g*(.062*s*side)-w*.03*s+f*.02*s,c+g*(.02*s*side)+f*.074*s+w*.0*s,.021*s,.018*s,.006)); return P
def arm(n,S,E_,W,r=1.,k=.05,hand=1.,side=1,fk=None):
    S,E_,W=v(*S),v(*E_),v(*W); f=nrm(W-E_); m=S+(E_-S)*.52
    P=[RC(n+'up',S,E_,.098*r,.076*r,k),EL(n+'bic',m+v(0,-.03*r,0),(.088*r,.092*r,.13*r),k),RC(n+'fo',E_,W,.080*r,.052*r,.035),EL(n+'fob',E_+(W-E_)*.28,(.083*r,.083*r,.115*r),.05)]
    return P+(fist(n+'h',W+f*.075*hand,f if fk is None else fk,hand,side) if hand else [])
def legs(b=1.,boot=1.,spread=0.):
    P=[]
    for s,sn in((-1,'L'),(1,'R')):
        hip,kn,an=(s*.135,.0,.95),(s*(.205+spread*.5),-.03,.54),(s*(.25+spread),.03,.13)
        P+=[RC(sn+'thigh',hip,kn,.150*b,.098*b,.05),EL(sn+'quad',(s*(.185+spread*.3),-.055,.76),(.112*b,.092*b,.20),.05),RC(sn+'shin',kn,an,.092*b,.062*b*boot,.05),EL(sn+'calf',(s*(.24+spread*.7),.055,.38),(.082*b,.08*b,.155),.05),
            EL(sn+'knee',(s*(.205+spread*.5),-.085,.545),(.062*b,.045*b,.07),.03),RC(sn+'foot',(s*(.25+spread),.05,.065),(s*(.285+spread),-.20,.05),.072*boot,.066*boot,.05)]
    return P
def torso(b=1.):
    P=[EL('rib',(0,.01,1.5),(.315*b,.205,.32),.05),EL('belly',(0,-.015,1.22),(.222*b,.158,.30),.13),EL('pelvis',(0,.01,1.0),(.225*b,.165,.15),.07),RC('neck',(0,.03,1.74),(0,.0,2.06),.118,.108,.05)]
    for s,n in((-1,'L'),(1,'R')):
        P+=[EL(n+'lat',(s*.225*b,.04,1.47),(.10*b,.13,.215),.10),EL(n+'pec',(s*.145*b,-.125,1.605),(.165*b,.098,.120),.03),RC(n+'trap',(s*.06,.04,1.93),(s*.33*b,.02,1.755),.085,.080,.06),EL(n+'delt',(s*.405*b,0,1.685),(.125*b,.135,.145),.035)]
    return P

def go(name,fn,*a,**k):
    pass
def shade_cloth(o,col,rou=.75,sheen=.6,weave=70):
    m=mat('cloth'+o.name,col,0,rou); B=m.node_tree.nodes['Principled BSDF']; B.inputs['Sheen Weight'].default_value=sheen; B.inputs['Sheen Tint'].default_value=(*[min(1,c*2.2+.05) for c in col],1); o.data.materials.clear(); o.data.materials.append(m)
    N,L=m.node_tree.nodes,m.node_tree.links; tc=N.new('ShaderNodeTexCoord'); w=N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=weave; w.inputs['Detail'].default_value=6; L.new(tc.outputs['Object'],w.inputs[0]); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35; b.inputs['Distance'].default_value=.004; L.new(w.outputs[0],b.inputs['Height']); L.new(b.outputs[0],B.inputs['Normal']); return m
def belt(P,z0,h,col,rou=.42,m=None,curve=.10,th=.02,buckles=()):
    zz=P.z-(z0-curve*0+curve*P.ax**2); d=np.abs(zz)-h; k=(m if m is not None else np.ones(len(P.V),bool)); P.set((d<0)&k,col,0.,rou,(0,1,0)); P.add(plate(d,th,.006),k*1.); P.seam(d,.006,.008,k*1.); P.stitch(np.abs(zz)-h+.012,P.x,((d<0)&k)*1.,off=0.,r=.003)
def straps(P,name,ts,w,col,m,rou=.42,th=.012,fx=(0,1,0),met=0.):
    t,a,L=P.limb(name)
    for tt in ts: d=np.abs((t-tt)*L)-w; P.set((d<0)&m,col,met,rou,fx); P.add(plate(d,th,.005),m*1.); P.seam(d,.005,.007,m*1.)
def main(name,box_,px_lo=520,px_hi=1000,spp=40,**k):
    lo=sys.argv[1]=='lo'; render(sys.argv[2],*box_,px_lo if lo else px_hi,18 if lo else spp,**k)
VOX=lambda: .018 if sys.argv[1]=='lo' else .014
