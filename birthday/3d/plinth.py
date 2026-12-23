# блюдо на мраморном постаменте: python plinth.py lo|hi id   -> out/<id>.png
from lib import *
import os
from PIL import Image
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as W2C
lo=sys.argv[1]=='lo'; ID=sys.argv[2]; F_='food/'
# id: строки названия, ширина постамента, высота предмета, макс. ширина, наклон, кадр (ширина, высота), пикселей по ширине, сдвиг x
D={'pizza':(['Пицца'],2.5,1.95,2.1,38,(3.5,3.0),1100,0),'fries':(['Картошка фри'],2.5,1.72,2.5,0,(3.5,3.0),1100,.32),'fish':(['Копчёная рыба'],2.7,1.5,2.7,34,(3.5,2.7),1100,0),
'chips':(['Чипсы'],1.55,1.5,1.6,0,(1.9,2.75),640,0),'toast':(['Гренки'],1.55,1.2,1.5,0,(1.9,2.75),640,0),
'beer':(['Пиво','разливное'],1.55,1.62,1.5,0,(1.9,2.9),640,.12),'grape':(['Пиво','грейпфрутовое'],1.55,1.68,1.5,0,(1.9,2.9),640,-.02),'jager':(['Егермейстер'],1.55,1.78,1.5,0,(1.9,2.9),640,0),'cola':(['Кока-кола'],1.55,1.68,1.5,0,(1.9,2.9),640,0)}
names,PW,IH,IW,TILT,(FW,FH),PX,DX=D[ID]
PH=.60 if len(names)==1 else .74; PD=1.25
def marble():
    m=mat('mb',(.006,.006,.0065),0,.12,coat=.5); N,L=m.node_tree.nodes,m.node_tree.links; B=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(len(ID)*1.7+(3.3 if ID=='pizza' else 0),sum(map(ord,ID))%9,.3); mp.inputs['Rotation'].default_value=(.3,.5,.4); L.new(tc.outputs['Object'],mp.inputs[0])
    n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=.75; n1.inputs['Detail'].default_value=8; n1.inputs['Roughness'].default_value=.58; n1.inputs['Distortion'].default_value=.6; L.new(mp.outputs[0],n1.inputs[0])
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.4955; e[0].color=(.006,.006,.0065,1); e[1].position=.5045; e[1].color=(.006,.006,.0065,1); a=e.new(.5); a.color=(.24,.155,.075,1); L.new(n1.outputs[0],r.inputs[0]); L.new(r.outputs[0],B.inputs['Base Color']); return m
mb=marble(); gold=mat('g',(1.,.60,.22),1,.12); letter=mat('lt',(1.,.64,.29),1,.26)
box('base',(0,0,.05),(PW/2+.09,PD/2+.09,.05),mb,.012); box('band',(0,0,.115),(PW/2+.035,PD/2+.035,.016),gold,.006); box('body',(0,0,PH/2+.06),(PW/2,PD/2,PH/2-.06),mb,.012); box('lip',(0,0,PH-.012),(PW/2+.018,PD/2+.018,.014),gold,.006); box('cap',(0,0,PH+.02),(PW/2+.018,PD/2+.018,.022),mb,.008); TOP=PH+.042
box('floor',(0,-1.6,-.05),(9,3.2,.05),mat('fl',(.003,.003,.0035),0,.20),.001)
# золотые буквы
fc=bpy.data.fonts.load(os.path.abspath('prata.ttf')); front=-PD/2
H0,H1=.135,PH-.03
def text(t,size,z):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.font=fc; c.size=size; c.align_x='CENTER'; c.extrude=.012; c.bevel_depth=.0028; c.bevel_resolution=2; c.offset=.0055; c.resolution_u=8; c.materials.append(letter); o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.rotation_euler=(math.pi/2,0,0); o.location=(0,front-.011,z); bpy.context.view_layer.update(); return o
def fit(t,mw,mh,zc):
    o=text(t,1,0); w,h=o.dimensions.x,o.dimensions.y; k=min(mw/w,mh); c=o.data; c.size=k; bpy.context.view_layer.update()
    bb=[o.matrix_world@Vector(b) for b in o.bound_box]; x=(min(b.x for b in bb)+max(b.x for b in bb))/2; 
    o.location.x-=x; o.location.z=zc-k*.33; return o
if len(names)==1: fit(names[0],PW*.82,.27,(H0+H1)/2)
else: fit(names[0],PW*.5,.245,H0+(H1-H0)*.71); fit(names[1],PW*.86,.225,H0+(H1-H0)*.27)
# предмет: плоскость с фото, даёт отражение и загораживает свет
im=Image.open(F_+ID+'.webp').convert('RGBA'); a=np.asarray(im)[...,3]; ys,xs=np.where(a>40); im=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1)); im.save(f'out/_{ID}.png'); w,h=im.size; k=min(IH/h,IW/w); w*=k; h*=k
EL=math.radians(7); D_=12.
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); zc=FH/2-.18; co.location=(0,-D_*math.cos(EL),zc+D_*math.sin(EL)); co.rotation_euler=(math.pi/2-EL,0,0); cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=36*D_/FW
s=bpy.context.scene; s.camera=co; q=.5 if lo else 1; s.render.resolution_x=round(PX*q); s.render.resolution_y=round(PX*q*FH/FW)
t=math.radians(TILT)+EL; up=Vector((0,math.sin(t),math.cos(t))); y0=-.12-(h*math.sin(t)/2*.8 if TILT else 0); lift=.17 if ID=='pizza' else (.07 if TILT else .0)
C=[Vector((DX-w/2,y0,TOP+lift)),Vector((DX+w/2,y0,TOP+lift))]; C+=[C[1]+up*h,C[0]+up*h]
me=bpy.data.meshes.new('i'); me.from_pydata([tuple(c) for c in C],[],[(0,1,2,3)]); uv=me.uv_layers.new(); 
for i,u in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[i].uv=u
ob=bpy.data.objects.new('i',me); bpy.context.collection.objects.link(ob)
m=bpy.data.materials.new('i'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); tx=N.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(os.path.abspath(f'out/_{ID}.png')); em=N.new('ShaderNodeEmission'); em.inputs[1].default_value=.75; tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); ou=N.new('ShaderNodeOutputMaterial'); L.new(tx.outputs[0],em.inputs[0]); L.new(tx.outputs[1],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(em.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],ou.inputs[0]); me.materials.append(m)
if TILT:   # доска под рыбой и круглая под пиццей: чёрный сланец с золотым краем
    n_=Vector((0,-math.cos(t),math.sin(t))); c=(C[0]+C[2])/2; sl=mat('sl',(.012,.012,.013),0,.42,noise=6); rt=(-math.degrees(t),0,0)
    if ID=='fish': box('slate',c-n_*.085,(w/2+.02,.03,h/2+.07),sl,.012,rt); box('rim',c-n_*.09,(w/2+.034,.022,h/2+.084),gold,.008,rt)
    else:
        R_=w/2+.10; rt=(90-math.degrees(t),0,0); c=c+n_*0
        lathe('plate',[(0,.0),(R_-.06,.0),(R_-.03,.012),(R_,.03),(R_+.008,.022),(R_,-.03),(0,-.03)],sl,c-n_*.10,rt,200); lathe('rim',[(R_-.012,.026),(R_-.004,.040),(R_+.010,.040),(R_+.018,.026),(R_+.012,.008),(R_,.006)],gold,c-n_*.10,rt,200)
# свет
light((0,.35,5.4),(0,.1,TOP),1.1,170,(1,.90,.74)); light((-4.2,-3.2,2.2),(0,-.5,.45),.7,250,(1,.86,.64),3.2); light((4.4,-2.8,1.9),(0,-.5,.45),.5,170,(1,.93,.82),3.); light((0,-6.,2.6),(0,-.6,.4),3.4,46,(1,.93,.82),.35); light((-1.3,-6.,.35),(0,-.6,.35),.5,16,(1,.9,.74),1.2)
light((0,-9.,-.95),(0,0,.4),5.,165,(1,.90,.74),1.5)   # в него «смотрят» лица букв
s.render.engine='CYCLES'; s.cycles.samples=36 if lo else 110; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=6; s.cycles.transparent_max_bounces=8; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - High Contrast'; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','2'))
W_=bpy.data.worlds.new('w'); s.world=W_; W_.use_nodes=True; W_.node_tree.nodes['Background'].inputs[1].default_value=0
s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'; s.render.filepath=f'out/{ID}_s.png'; tt=time.time(); bpy.ops.render.render(write_still=True)
# сам предмет кладём поверх пиксель в пиксель из фото: цвета и резкость не меняются
R=np.asarray(Image.open(s.render.filepath).convert('RGBA'),np.float32)/255; Y,X=R.shape[:2]
yy,xx=np.mgrid[0:Y,0:X].astype(np.float32); hc=sum((W2C(s,co,c) for c in C),Vector((0,0,0)))/4; hx,hy=hc.x*X,(1-hc.y)*Y; rr=np.sqrt(((xx-hx)/(.50*X))**2+((yy-hy)/(.42*Y))**2); glow=np.clip(1-rr,0,1)**1.6*.62; GL=glow[...,None]*np.array([.60,.36,.17],np.float32); GL+=np.random.default_rng(1).normal(0,.004,GL.shape[:2])[...,None]*(glow[...,None]>.004)
R=R[...,:3]*R[...,3:]+GL*(1-R[...,3:]); R=Image.fromarray((R*255+.5).clip(0,255).astype(np.uint8)); P=[W2C(s,co,c) for c in C]; P=[(p.x*X,(1-p.y)*Y) for p in P]; iw,ih=im.size; Q=[(0,ih),(iw,ih),(iw,0),(0,0)]
A=[];b=[]
for (x,y),(u,v_) in zip(P,Q): A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v_*x,-v_*y]]; b+=[u,v_]
kf=np.linalg.solve(np.array(A),np.array(b)); sc=iw/abs(P[1][0]-P[0][0]); 
ov=np.asarray(im,np.float32)/255; ov[...,:3]*=ov[...,3:]; ov=np.dstack([np.asarray(Image.fromarray(ov[...,i]).transform((X*2,Y*2),Image.PERSPECTIVE,[kf[0]/2,kf[1]/2,kf[2],kf[3]/2,kf[4]/2,kf[5],kf[6]/2,kf[7]/2],Image.BICUBIC).resize((X,Y),Image.BOX)) for i in range(4)])
r=np.asarray(R,np.float32)/255; al=np.clip(ov[...,3:],0,1); out=r*(1-al)+np.clip(ov[...,:3],0,1); sm_=lambda a,b,v_: np.clip((v_-a)/(b-a),0,1)**2*(3-2*np.clip((v_-a)/(b-a),0,1)); U=xx/X; V_=yy/Y; mk=sm_(0,.035,U)*sm_(0,.035,1-U)*sm_(0,.05,V_)*sm_(0,.10,1-V_); BG=np.array([5,5,6],np.float32)/255; out=BG+out*(1-BG)*mk[...,None]; Image.fromarray((out*255+.5).clip(0,255).astype(np.uint8)).save(f'out/{ID}.png'); print(ID,(X,Y),round(time.time()-tt),'s',flush=True)
