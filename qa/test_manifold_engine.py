"""Cloud engine tests (need manifold3d; skipped when it is not installed)."""
import struct,unittest
try:
 import numpy as np
 import manifold3d
 HAVE=True
except ImportError:HAVE=False
from design_ai import core
def part(shape,size,position=(0,0,0),op='add',rotation=(0,0,0)):return {'shape':shape,'size':list(size),'position':list(position),'rotation':list(rotation),'operation':op}
def scene(*parts):return {'title':'t','summary':'s','color':'#ffffff','parts':list(parts)}
def read(stl):
 count=struct.unpack('<I',stl[80:84])[0];assert len(stl)==84+50*count
 data=np.frombuffer(stl[84:],dtype=np.dtype([('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')]))
 return count,data['v'].reshape(-1,3)
@unittest.skipUnless(HAVE,'manifold3d not installed')
class ManifoldEngineTests(unittest.TestCase):
 def setUp(self):
  from design_ai import manifold_engine;self.e=manifold_engine
 def test_sphere_is_a_full_sphere_on_the_floor(self):
  count,v=read(self.e.render_scene(scene(part('sphere',(40,40,40),(0,0,20)))))
  self.assertAlmostEqual(v[:,2].min(),0,places=3);self.assertAlmostEqual(v[:,2].max(),40,delta=.02)
  self.assertAlmostEqual(v[:,0].max()-v[:,0].min(),40,delta=.05)
 def test_hole_is_cut_and_volume_is_exact(self):
  body=self.e.build(scene(part('box',(40,30,10)),part('cylinder',(10,10,40),(0,0,0),'subtract')))
  self.assertAlmostEqual(body.volume(),40*30*10-np.pi*25*10,delta=15)
 def test_every_shape_builds_and_rotation_is_applied(self):
  for shape in core.SHAPES:self.assertGreater(read(self.e.render_scene(scene(part(shape,(30,20,10)))))[0],0)
  _,v=read(self.e.render_scene(scene(part('box',(40,10,10),(0,0,0),'add',(0,0,90)))))
  self.assertAlmostEqual(v[:,1].max()-v[:,1].min(),40,delta=.01)
 def test_new_shapes_have_exact_volumes_and_sit_on_the_floor(self):
  w,d,h=40,30,20
  expect={'wedge':w*d*h/2,'triprism':w*d*h/2,'pyramid':w*d*h/3}
  for shape,volume in expect.items():
   body=self.e.build(scene(part(shape,(w,d,h))));self.assertAlmostEqual(body.volume(),volume,delta=volume*.002,msg=shape)
   _,v=read(self.e.to_stl(body));self.assertAlmostEqual(v[:,2].min(),0,places=3);self.assertAlmostEqual(v[:,2].max()-v[:,2].min(),h,delta=.01)
  cap=self.e.build(scene(part('capsule',(20,20,60))))      # radius 10, total height 60
  self.assertAlmostEqual(cap.volume(),np.pi*100*40+4/3*np.pi*1000,delta=120)      # round ends whatever the height
  flat=self.e.build(scene(part('capsule',(20,20,20))));self.assertAlmostEqual(flat.volume(),4/3*np.pi*1000,delta=120)
  _,v=read(self.e.to_stl(cap));self.assertAlmostEqual(v[:,2].max(),60,delta=.02)
 def test_new_shapes_respect_the_m5_bed(self):
  for shape in ['wedge','triprism','pyramid','capsule']:
   self.e.render_scene(scene(part(shape,(235,235,250))))
   with self.assertRaises(core.DesignError):self.e.render_scene(scene(part(shape,(236,100,100))))
   with self.assertRaises(core.DesignError):self.e.render_scene(scene(part(shape,(100,100,251))))
 def test_disconnected_and_oversized_are_refused(self):
  with self.assertRaises(core.DesignError):self.e.render_scene(scene(part('box',(10,10,10)),part('box',(10,10,10),(50,0,0))))
  with self.assertRaises(core.DesignError):self.e.render_scene(scene(part('box',(240,10,10))))
  with self.assertRaises(core.DesignError):self.e.render_scene(scene(part('box',(10,10,10)),part('box',(40,40,40),(0,0,0),'subtract')))
 def test_invalid_scene_never_reaches_the_engine(self):
  with self.assertRaises(core.DesignError):self.e.render_scene({'title':'x'})
if __name__=='__main__':unittest.main()
