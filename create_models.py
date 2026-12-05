from pathlib import Path
import trimesh, numpy as np, math
from trimesh.visual.material import PBRMaterial

OUT=Path('/mnt/data/digital-gift/public/models')
OUT.mkdir(parents=True,exist_ok=True)

MATS={
 'walnut': PBRMaterial(name='dark walnut', baseColorFactor=[92,55,35,255], roughnessFactor=0.78),
 'walnutLight': PBRMaterial(name='walnut edge', baseColorFactor=[133,82,52,255], roughnessFactor=0.72),
 'woodDark': PBRMaterial(name='wood shadow', baseColorFactor=[58,37,27,255], roughnessFactor=0.85),
 'cream': PBRMaterial(name='warm ivory enamel', baseColorFactor=[210,197,169,255], roughnessFactor=0.54),
 'creamLight': PBRMaterial(name='ivory highlight', baseColorFactor=[235,222,195,255], roughnessFactor=0.48),
 'screen': PBRMaterial(name='smoked CRT glass', baseColorFactor=[20,30,31,255], metallicFactor=0.05, roughnessFactor=0.2),
 'black': PBRMaterial(name='soft black', baseColorFactor=[35,34,31,255], roughnessFactor=0.6),
 'metal': PBRMaterial(name='brushed brass', baseColorFactor=[160,119,63,255], metallicFactor=0.72, roughnessFactor=0.32),
 'shade': PBRMaterial(name='aged brass shade', baseColorFactor=[139,94,51,255], metallicFactor=0.65, roughnessFactor=0.38),
 'linen': PBRMaterial(name='linen diffuser', baseColorFactor=[243,208,143,255], roughnessFactor=0.82),
 'rubber': PBRMaterial(name='rubber', baseColorFactor=[49,45,39,255], roughnessFactor=0.92),
}

def box(extents, center, mat, name=None):
    m=trimesh.creation.box(extents=extents)
    m.apply_translation(center)
    m.visual.material=MATS[mat]
    if name: m.metadata['name']=name
    return m

def cyl(radius, height, center, mat, sections=32, name=None, radius2=None):
    if radius2 is None:
        m=trimesh.creation.cylinder(radius=radius, height=height, sections=sections)
    else:
        m=trimesh.creation.cone(radius=radius, height=height, sections=sections)
        # cone is tapered to point; only for simple shade use cylinder radius, add separate rings
    m.apply_translation(center)
    m.visual.material=MATS[mat]
    if name: m.metadata['name']=name
    return m

def cyl_y(radius, height, center, mat, sections=32, name=None):
    m=trimesh.creation.cylinder(radius=radius, height=height, sections=sections)
    m.apply_transform(trimesh.geometry.align_vectors([0,0,1],[0,1,0]))
    m.apply_translation(center)
    m.visual.material=MATS[mat]
    if name: m.metadata['name']=name
    return m

def rod_between(a,b,r,mat,sections=24,name=None):
    a=np.array(a,dtype=float); b=np.array(b,dtype=float)
    vec=b-a; length=np.linalg.norm(vec)
    m=trimesh.creation.cylinder(radius=r,height=length,sections=sections)
    m.apply_transform(trimesh.geometry.align_vectors([0,0,1],vec/length))
    m.apply_translation((a+b)/2)
    m.visual.material=MATS[mat]
    if name: m.metadata['name']=name
    return m

def scene_export(meshes,path):
    scene=trimesh.Scene()
    for i,m in enumerate(meshes): scene.add_geometry(m,geom_name=m.metadata.get('name',f'part-{i}'))
    glb=scene.export(file_type='glb')
    (OUT/path).write_bytes(glb)
    print(path, len(glb))

# Desk: 6.4 x 2.25m scale, top at y=.92
parts=[]
parts.append(box((6.4,.16,2.25),(0,.91,0),'walnut','desk-top'))
# subtle inlaid front and side trim
parts.append(box((6.34,.035,.028),(0,.82,.99),'walnutLight','front-inlay'))
parts.append(box((.028,.035,2.2),(-3.17,.82,0),'walnutLight','left-inlay'))
parts.append(box((.028,.035,2.2),(3.17,.82,0),'walnutLight','right-inlay'))
for x in (-2.78,2.78):
    for z in (-.78,.78):
        parts.append(box((.18,.82,.18),(x,.40,z),'woodDark','desk-leg'))
# modest front apron and drawers
parts.append(box((5.65,.32,.12),(0,.62,.82),'woodDark','front-apron'))
for x in (-1.55,0,1.55):
    parts.append(box((1.24,.25,.16),(x,.61,.91),'walnut','drawer-front'))
    parts.append(cyl(.035,.065,(x,.61,.997),'metal',20,'drawer-pull'))
scene_export(parts,'walnut-desk.glb')

# Vintage CRT computer, front points +Z. Bounding ~1.7w x1.3h x.9d
parts=[]
parts.append(box((1.78,1.18,.86),(0,.72,0),'cream','crt-shell'))
# screen bezel and glass
parts.append(box((1.42,.78,.075),(0,.85,.448),'creamLight','screen-bezel'))
parts.append(box((1.27,.64,.025),(0,.86,.492),'black','screen-inner'))
parts.append(box((1.21,.58,.012),(0,.86,.51),'screen','screen-glass'))
# subtle screen edge highlight
parts.append(box((1.18,.012,.008),(0,1.15,.522),'cream','bezel-top-highlight'))
# lower control panel / floppy slot
parts.append(box((1.38,.18,.08),(0,.22,.455),'creamLight','control-panel'))
parts.append(box((.54,.035,.018),(-.34,.205,.51),'woodDark','floppy-slot'))
# buttons on lower right
for i in range(3):
    parts.append(cyl(.034,.026,(.39+i*.12,.22,.51),'metal',16,'control-button'))
# tiny power indicator
parts.append(cyl(.018,.018,(.64,.22,.51),'linen',16,'power-indicator'))
# base pedestal and foot
parts.append(box((.8,.16,.5),(0,.10,-.02),'cream','crt-foot'))
parts.append(box((1.02,.085,.56),(0,.035,-.02),'creamLight','crt-foot-lip'))
# back vents
for i in range(7):
    parts.append(box((.075,.018,.014),(-.42+i*.14,.65,-.44),'woodDark','rear-vent'))
scene_export(parts,'retro-computer.glb')

# Articulated desk lamp with brass and linen shade
parts=[]
parts.append(cyl_y(.34,.10,(-.1,.08,0),'metal',48,'lamp-base'))
parts.append(cyl_y(.27,.025,(-.1,.135,0),'black',48,'lamp-base-pad'))
# articulated neck with pivot knobs
rod_between([-.1,.17,0],[.12,.88,0],.045,'metal',24,'lamp-lower-stem')
parts.append(cyl_y(.095,.10,(.12,.88,0),'shade',32,'lamp-joint'))
rod_between([.12,.88,0],[.56,1.14,0],.038,'metal',24,'lamp-upper-arm')
parts.append(cyl_y(.075,.065,(.56,1.14,0),'metal',28,'lamp-head-joint'))
# angled shade: truncated cone generated manually via lathe-ish ring mesh
# shade points from wide opening below to narrow neck above
rings=[]
for y,rad in [(0,.32),(.08,.29),(.34,.15),(.39,.13)]:
    rings.append((y,rad))
verts=[]; faces=[]; seg=40
for y,r in rings:
    for i in range(seg):
        a=2*math.pi*i/seg; verts.append([.62+r*math.cos(a),1.08+y,.0+r*math.sin(a)])
for j in range(len(rings)-1):
    for i in range(seg):
        a=j*seg+i; b=j*seg+(i+1)%seg; c=(j+1)*seg+(i+1)%seg; d=(j+1)*seg+i
        faces.extend([[a,b,c],[a,c,d]])
shade=trimesh.Trimesh(vertices=np.array(verts),faces=np.array(faces),process=True)
shade.visual.material=MATS['shade']; shade.metadata['name']='lamp-shade'
parts.append(shade)
# inside diffuser disc
parts.append(cyl_y(.25,.025,(.62,1.095,0),'linen',40,'lamp-diffuser'))
# bulb
parts.append(cyl_y(.065,.1,(.62,1.04,0),'linen',24,'lamp-bulb'))
scene_export(parts,'brass-desk-lamp.glb')
