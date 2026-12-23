# золотые стойки с бархатным канатом: python rope.py lo|hi out.png
from lib import *
import os
lo=sys.argv[1]=='lo'; g=mat('g',(1.,.58,.21),1,.09); FWm=4.6
def post(x):
    lathe('p',[(0,0),(.27,0),(.275,.012),(.27,.03),(.24,.042),(.20,.052),(.10,.075),(.055,.10),(.040,.13),(.036,.16),(.036,1.16),(.052,1.17),(.056,1.185),(.052,1.20),(.040,1.21),(.040,1.25),(.060,1.262),(.066,1.28),(.060,1.298),(.034,1.31),(.030,1.33)],g,(x,0,0),n=128)
    a=np.linspace(-1.25,math.pi/2,24); lathe('b',[(max(.092*math.cos(t),0),1.415+.092*math.sin(t)) for t in a],g,(x,0,0),n=96)
    for s in(-1,1): tube('h',[(x+s*.045,0,1.23),(x+s*.10,0,1.25),(x+s*.135,0,1.215),(x+s*.12,0,1.175)],.011,g)
def velvet():
    m=mat('v',(.22,.004,.012),0,.62); B=m.node_tree.nodes['Principled BSDF']; B.inputs['Sheen Weight'].default_value=1.; B.inputs['Sheen Roughness'].default_value=.28; B.inputs['Sheen Tint'].default_value=(1.,.16,.14,1); N,L=m.node_tree.nodes,m.node_tree.links; tc=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=46; n.inputs['Detail'].default_value=6; L.new(tc.outputs['Object'],n.inputs[0]); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.4; b.inputs['Distance'].default_value=.012; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],B.inputs['Normal']); return m
vm=velvet()
def rope(x0,x1,sag):
    n=40; w=x1-x0; P=[(x0+w*i/n,-.02*math.sin(math.pi*i/n),1.15-sag*(1-(2*i/n-1)**2)) for i in range(n+1)]; tube('r',P[2:-2],.062,vm,res=10)
    for a,b in((P[0],P[3]),(P[-1],P[-4])): a_,b_=np.array(a),np.array(b); d=(b_-a_)/np.linalg.norm(b_-a_); tube('c',[a_-d*.02,a_+d*.03,a_+d*.05,a_+d*.075,a_+d*.22,a_+d*.235],[.014,.02,.05,.072,.072,.058],g)
X=1.42
for x in(-X,X): post(x)
rope(-X+.125,X-.125,.52); rope(X+.125,X+2.9,.52); rope(-X-2.9,-X-.125,.52)
#box('floor',(0,2,-.05),(12,8,.05),mat('fl',(.002,.002,.0022),0,.15),.001)
light((-3.4,-3.4,3.2),(0,0,.7),1.2,300,(1,.92,.80),2.6); light((3.8,-2.6,2.4),(0,0,.7),.5,120,(1,.95,.88),3.); light((0,2.8,3.2),(0,0,.8),4.,170,(1,.80,.55),.7); light((0,-6,1.),(0,0,.7),7.,150,(1,.88,.70),3.); light((-5,.5,1.),(0,0,.8),.4,90,(1,.8,.6),2.); light((5,.5,1.),(0,0,.8),.4,90,(1,.8,.6),2.)
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=36 if lo else 120; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=6; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - High Contrast'; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','1'))
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b_=w.node_tree.nodes['Background']; b_.inputs[0].default_value=(.9,.62,.38,1); b_.inputs[1].default_value=.16; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'
D=9.; e=math.radians(5); c=bpy.data.cameras.new('c'); c.sensor_width=36; c.lens=36*D/FWm; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); co.location=(0,-D*math.cos(e),.62+D*math.sin(e)); co.rotation_euler=(math.pi/2-e,0,0); s.camera=co
s.render.resolution_x=600 if lo else 1400; s.render.resolution_y=round(s.render.resolution_x*2.15/FWm); s.render.filepath=sys.argv[2]; t=time.time(); bpy.ops.render.render(write_still=True); print('rope',round(time.time()-t),'s')
