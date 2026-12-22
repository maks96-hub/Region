# золотые цифры дат: python gold.py lo|hi out.png 12   -> лист кадров поворота (7 колонок)
from lib import *
import os
from PIL import Image
HERE=os.path.dirname(os.path.abspath(sys.argv[0])); lo=sys.argv[1]=='lo'; txt=sys.argv[3]
c=bpy.data.curves.new('t','FONT'); c.body=txt; c.font=bpy.data.fonts.load(os.path.join(HERE,'yes_latin.ttf')); c.size=1.5; c.align_x='CENTER'; c.extrude=.115; c.bevel_depth=.026; c.bevel_resolution=5; c.resolution_u=24; c.space_character=.97
t=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(t); t.rotation_euler=(math.pi/2,0,0)
face=mat('face',(.86,.47,.13),1,.24,noise=4); edge=mat('edge',(1.,.62,.22),1,.09); c.materials.append(face)
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(t.evaluated_get(dg)); bpy.data.objects.remove(t)
me.materials.append(edge)
for p in me.polygons: p.material_index=0 if abs(p.normal.z)>.995 else 1
xs=[q.co.x for q in me.vertices]; ys=[q.co.y for q in me.vertices]; mx,my=(max(xs)+min(xs))/2,min(ys)
for q in me.vertices: q.co.x-=mx; q.co.y-=my
from mathutils import Matrix
me.transform(Matrix.Rotation(math.pi/2,4,'X')); o=bpy.data.objects.new('n',me); bpy.context.collection.objects.link(o); H=max(ys)-my
# полосы света, которые бегут по граням при повороте
for a,w,pw in((-66,.6,120),(-34,.22,40),(-11,.55,16),(17,.18,22),(38,.26,46),(66,.7,120)):
    r=math.radians(a); light((6*math.sin(r),-6*math.cos(r),H*.62),(0,0,H*.5),w,pw,(1,.95,.86),3.2)
light((0,-3.4,4.2),(0,0,H*.5),2.4,34,(1,.95,.86),.7); light((0,2.4,2.8),(0,0,H*.5),3.,150,(1,.82,.55),.5)
s=bpy.context.scene; px=200 if lo else 360; W=1.98; Z0,Z1=-.06,H+.08; hh=Z1-Z0
for k in list(bpy.data.objects):
    if k.type=='LIGHT': k.visible_camera=False
s.render.engine='CYCLES'; s.cycles.samples=16 if lo else 26; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=5; s.render.use_persistent_data=True; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - High Contrast'; s.view_settings.exposure=.15
s.render.threads_mode='FIXED'; s.render.threads=2
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.9,.62,.38,1); bg.inputs[1].default_value=.07
cam=bpy.data.cameras.new('c'); cam.sensor_fit='VERTICAL'; cam.sensor_height=24; D=5.; cam.lens=24*D/hh; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); co.location=(0,-D,(Z0+Z1)/2); co.rotation_euler=(math.pi/2,0,0); s.camera=co
s.render.resolution_y=px; s.render.resolution_x=round(px*W/hh)
A=[-30,-12,0,14,30] if lo else [i*4-36 for i in range(19)]
Fm=[]; tt=time.time()
for a in A:
    o.rotation_euler=(0,0,math.radians(a)); s.render.filepath=sys.argv[2]+'.f.png'; bpy.ops.render.render(write_still=True); Fm.append(Image.open(sys.argv[2]+'.f.png').convert('RGBA'))
w_,h_=Fm[0].size; col=5; S=Image.new('RGBA',(w_*col,h_*math.ceil(len(A)/col)))
for i,f in enumerate(Fm): S.paste(f,(i%col*w_,i//col*h_))
S.save(sys.argv[2]); print('gold',txt,(w_,h_),round(time.time()-tt),'s',flush=True)
