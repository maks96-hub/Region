# монета 500 лей: python coin.py lo|hi out.png  -> лист поворотов
from lib import *
from PIL import Image
import os
lo=sys.argv[1]=='lo'; g=mat('g',(1.,.58,.20),1,.10); g2=mat('g2',(.80,.40,.10),1,.32,noise=7); bl=mat('bl',(.006,.006,.007),0,.22,coat=.8)
E_=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(E_); L_=[]
P=[(0,-.09),(.93,-.09),(.985,-.075),(1.,-.05),(1.,.05),(.985,.075),(.93,.09),(.895,.09),(.875,.062),(.80,.058),(.782,.074),(.765,.074),(.750,.036),(0,.036)]
L_.append(lathe('rim',P,g,rot=(90,0,0),n=360)); L_.append(lathe('field',[(0,.040),(.752,.040)],bl,rot=(90,0,0),n=200))
for i in range(72):   # зернь по кругу
    a=i/72*2*math.pi; bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.021,location=(.838*math.cos(a),-.062,.838*math.sin(a))); o=bpy.context.object; o.data.materials.append(g); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); L_.append(o)
for i in range(150):  # насечка на ребре
    a=i/150*2*math.pi; o=box('t',(1.0*math.cos(a),0,1.0*math.sin(a)),(.010,.050,.011),g,.004,(0,-math.degrees(a),0)); L_.append(o)
g3=mat('g3',(1.,.64,.28),1,.24)
def text(t,font,size,z,ex=.05,sp=1.):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.font=bpy.data.fonts.load(os.path.abspath(font)); c.size=size; c.align_x='CENTER'; c.extrude=ex; c.bevel_depth=.013 if size>.6 else .008; c.bevel_resolution=4; c.resolution_u=20; c.space_character=sp; c.materials.append(g if size>.6 else g3); o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.rotation_euler=(math.pi/2,0,0); bpy.context.view_layer.update(); bb=[o.matrix_world@__import__('mathutils').Vector(b) for b in o.bound_box]; o.location=(-(min(b.x for b in bb)+max(b.x for b in bb))/2,-.055,z); L_.append(o)
text('500','yes_latin.ttf',.92,-.16,sp=.95); text('лей','yeseva-cyrillic.ttf',.36,-.53,.035,1.04)
for s_ in(-1,1): L_.append(box('l',(s_*.47,-.045,-.44),(.085,.012,.006),g,.004))
for o in L_: o.parent=E_
for a,w,pw in((-64,.7,130),(-36,.26,44),(-12,.7,20),(16,.2,24),(40,.3,46),(66,.8,120)):
    r=math.radians(a); light((6*math.sin(r),-6*math.cos(r),.5),(0,0,0),w,pw,(1,.94,.84),4.2)
light((0,-7.,.2),(0,0,0),2.2,42,(1,.90,.72),2.2)
light((0,-4.,4.4),(0,0,0),2.6,50,(1,.95,.86),.8); light((0,3.,2.4),(0,0,0),3.,150,(1,.82,.55),.6); light((0,-7,-2.2),(0,0,0),4,30,(1,.8,.55),.8)
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=20 if lo else 130; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=5; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - High Contrast'; s.view_settings.exposure=.1; s.render.use_persistent_data=True; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','1'))
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(.9,.62,.38,1); b.inputs[1].default_value=.05
c=bpy.data.cameras.new('c'); D=6.; c.sensor_fit='VERTICAL'; c.sensor_height=24; c.lens=24*D/2.12; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); co.location=(0,-D,0); co.rotation_euler=(math.pi/2,0,0); s.camera=co
px=300 if lo else 960; s.render.resolution_x=s.render.resolution_y=px
A=[-13]; Fm=[]; t=time.time()
for a in A: E_.rotation_euler=(math.radians(0),0,math.radians(a)); s.render.filepath=sys.argv[2]+'.f.png'; bpy.ops.render.render(write_still=True); Fm.append(Image.open(sys.argv[2]+'.f.png').convert('RGBA'))
S=Image.new('RGBA',(px*min(5,len(A)),px*math.ceil(len(A)/5)))
for i,f in enumerate(Fm): S.paste(f,(i%5*px,i//5*px))
S.save(sys.argv[2]); print('coin',round(time.time()-t),'s')
