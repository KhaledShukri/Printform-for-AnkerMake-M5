"""Local engine tests for the new AI shapes (wedge, triprism, pyramid, capsule) with the real Blender (skipped when Blender is missing).
Run: PRINTFORM_BLENDER=<blender.exe> python -m unittest qa.test_blender_shapes"""
import os,struct,unittest
from pathlib import Path
import numpy as np
from design_ai import core
EXE=os.environ.get('PRINTFORM_BLENDER') or core.configuration()[0] or next((str(p) for p in Path('C:/Program Files/Blender Foundation').glob('Blender*/blender.exe')),'')
def part(shape,size,position=(0,0,0),op='add',rotation=(0,0,0)):return {'shape':shape,'size':list(size),'position':list(position),'rotation':list(rotation),'operation':op}
def scene(*parts):return {'title':'t','summary':'s','color':'#ffffff','parts':list(parts)}
def read(stl):
 count=struct.unpack('<I',stl[80:84])[0];assert len(stl)==84+50*count
 v=np.frombuffer(stl[84:],dtype=np.dtype([('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')]))['v'].astype(float)
 volume=sum(np.dot(a,np.cross(b,c)) for a,b,c in v)/6
 return v.reshape(-1,3),abs(volume)
@unittest.skipUnless(EXE and Path(EXE).is_file(),'Blender not installed')
class BlenderShapeTests(unittest.TestCase):
 def render(self,*parts):return read(core.render_scene(scene(*parts),EXE))
 def test_new_shapes_have_the_expected_volume_and_sit_on_the_floor(self):
  w,d,h=40,30,20
  for shape,volume in {'wedge':w*d*h/2,'triprism':w*d*h/2,'pyramid':w*d*h/3}.items():
   v,vol=self.render(part(shape,(w,d,h)));self.assertAlmostEqual(vol,volume,delta=volume*.002,msg=shape)
   self.assertAlmostEqual(v[:,2].min(),0,places=2);self.assertAlmostEqual(v[:,2].max(),h,places=2)
  v,vol=self.render(part('capsule',(20,20,60)));self.assertAlmostEqual(vol,np.pi*100*40+4/3*np.pi*1000,delta=250);self.assertAlmostEqual(v[:,2].max(),60,places=2)
 def test_new_shapes_combine_with_other_parts_and_respect_the_bed(self):
  v,_=self.render(part('box',(60,60,10)),part('pyramid',(40,40,30),(0,0,20)));self.assertAlmostEqual(v[:,2].max(),40,places=2)   # box z -5..5 plus pyramid z 5..35, grounded
  with self.assertRaises(core.DesignError):self.render(part('wedge',(236,100,100)))
if __name__=='__main__':unittest.main()
