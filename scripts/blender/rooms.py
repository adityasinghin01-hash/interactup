# The 3D pictures on the page: four rooms, four steps, the lamp, and the yellow one. Same bubble as src/crowd.js.
# blender --background --python scripts/blender/rooms.py -- <out folder> <scene,scene|all> [samples] [scale%]
import bpy, math, sys, random
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; WANT = A[1]; SPP = int(A[2]) if len(A) > 2 else 96; PCT = int(A[3]) if len(A) > 3 else 100
BLUE, YEL, INK, ORG, PNK, PUR, WHT = '#2A5CFF', '#FFCB26', '#101223', '#FF7A3D', '#F27DB4', '#7C7AF2', '#FFFFFF'

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = SPP; c.use_denoising = True; c.max_bounces = 6
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
        for d in p.devices: d.use = True
        c.device = 'GPU'
    except Exception as e: print('CPU', e)
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.resolution_percentage = PCT
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*lin('#DCE4FF'), 1); bg.inputs[1].default_value = .75
    return s

MATS = {}
def mat(name, col, rough=.42, coat=.35, emit=0):
    if name in MATS and MATS[name].name in bpy.data.materials: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .2
    if emit: b.inputs['Emission Color'].default_value = (*lin(col), 1); b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m; return m

def skin(col):
    n = 'skin' + col
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; v = t.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'
    t.links.new(v.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .36; b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .18
    MATS[n] = m; return m

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

def bubble(x, y, z=0, r=1, yaw=0, tilt=0, col=WHT, mouth=0, blink=False, lean=0):
    """yaw: 0 looks at the viewer, + turns to its left (screen right)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=72, ring_count=48, radius=1); o = bpy.context.object; me = o.data
    t = Vector((-.52, -.12, -.84)).normalized(); base = lin(col); warm = col != WHT
    vc = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices):
        p = v.co.copy(); a = math.acos(max(-1, min(1, p.dot(t)))); k = .46 * math.exp(-(a * a) / .05)
        ck = math.hypot(abs(p.x) - .66, (p.z + .13) * 1.5); bl = max(0, min(1, (.27 - ck) / .24)) if p.y < -.2 else 0; bl = bl * bl * (3 - 2 * bl) * (.42 if warm else .34)
        blush = lin('#FF7A4A') if warm else lin('#FF9FB4'); vc.data[i].color = (*[base[j] * (1 - bl) + blush[j] * bl for j in range(3)], 1)
        v.co = Vector((p.x * 1.13 * (1 + k * .9), p.y * .84 * (1 + k * .4), p.z * (1 + k)))
    smooth(o); me.materials.append(skin(col)); parts = [o]
    ink = mat('eye', '#0B0A10', .12, 1)
    for e in range(3):
        mid = e == 1; px = (e - 1) * .4; pz = -.2 - mouth * .05 if mid else .12; py = -.84 * math.sqrt(max(0, 1 - (px / 1.13) ** 2 - pz * pz))
        w = .1 + mouth * .07 if mid else .125; h = (.1 + mouth * .15 if mid else (.022 if blink else .168))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1, location=(px, py, pz)); d = bpy.context.object; d.scale = (w, .06, h); d.rotation_euler = (0, 0, px * .55); smooth(d); d.data.materials.append(ink); parts.append(d)
        if not mid and not blink:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1, location=(px - .035, py - .052, pz + .065)); g = bpy.context.object; g.scale = (.034, .02, .042); smooth(g); g.data.materials.append(mat('glint', WHT, .3, 0, 1.2)); parts.append(g)
    bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.object
    for p in parts: p.parent = root
    root.scale = (r, r, r); root.rotation_euler = (tilt, lean, yaw); root.location = (x, y, z + r * 1.16); return root

def look(x, y, tx, ty, k=.55):
    """turn toward a point, but never so far that the face is lost"""
    a = math.atan2(tx - x, -(ty - y)); a = max(-1.25, min(1.25, a if abs(a) < 2 else math.copysign(1.4, a))); return a * k

def cyl(x, y, z, r, h, m, bevel=.08, seg=96):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=(x, y, z + h / 2)); o = bpy.context.object; o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 5; b.limit_method = 'ANGLE'; smooth(o); return o
def cube(x, y, z, sx, sy, sz, m, bevel=.12, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + sz / 2)); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.rotation_euler = rot; o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 5; smooth(o); return o
def rod(a, b, r, m):
    a, b = Vector(a), Vector(b); d = b - a; bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=d.length, location=(a + b) / 2); o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.data.materials.append(m); smooth(o); return o
def ball(x, y, z, r, m, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale = sc; o.data.materials.append(m); smooth(o); return o
def ring(x, y, z, r, t, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=96, minor_segments=20, location=(x, y, z), rotation=rot); o = bpy.context.object; o.data.materials.append(m); smooth(o); return o
def text(s, x, y, z, size, m, rot=(math.pi / 2, 0, 0), ext=.03):
    bpy.ops.object.text_add(location=(x, y, z), rotation=rot); o = bpy.context.object; o.data.body = s; o.data.size = size; o.data.extrude = ext; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'; o.data.bevel_depth = .012
    try: o.data.font = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf')
    except Exception: pass
    o.data.materials.append(m); return o
def mic(x, y, z, h, hx, hy):
    k = mat('ink', INK, .35, .5); cyl(x, y, z, .42, .1, k, .04); rod((x, y, z + .1), (x, y, z + h), .055, k); top = Vector((x + hx, y + hy, z + h + .28)); rod((x, y, z + h), top, .05, k)
    d = Vector((hx, hy, .1)).normalized(); rod(top - d * .1, top + d * .55, .13, k); o = ball(*(top + d * .7), .24, mat('mesh', '#8E95B5', .5, .1)); return o

def cyc(col, floor=None):
    """one seamless colour: floor and wall in a single sweep"""
    m = mat('cyc' + col, col, .85, 0); P = []; R = 5; Y = 9
    prof = [(-40, 0), (Y - R, 0)] + [(Y - R + R * math.sin(a * math.pi / 24), R - R * math.cos(a * math.pi / 24)) for a in range(1, 13)] + [(Y, 60)]
    vs = [(x, y, z) for y, z in prof for x in (-80, 80)]; fs = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]
    me = bpy.data.meshes.new('cyc'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('cyc', me); bpy.context.collection.objects.link(o); me.materials.append(m); smooth(o); return o
def catcher():
    bpy.ops.mesh.primitive_plane_add(size=80); o = bpy.context.object; o.is_shadow_catcher = True; bpy.context.scene.render.film_transparent = True; return o

def light(power=1500, size=7, loc=(-7, -9, 13), tgt=(0, 0, 0), col='#FFF6EA'):
    d = bpy.data.lights.new('k', 'AREA'); d.energy = power; d.size = size; d.color = lin(col); o = bpy.data.objects.new('k', d); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def camera(w, h, tgt, dist=26, elev=24, lens=85, yaw=0):
    s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = h; c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); e = math.radians(elev); y = math.radians(yaw); t = Vector(tgt)
    o.location = t + Vector((math.sin(y) * math.cos(e), -math.cos(y) * math.cos(e), math.sin(e))) * dist; o.rotation_euler = (t - o.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); s.camera = o
    global CAM; CAM = o
def spot(x, y, z, r=1):
    """where the yellow one stands, in % of the picture: feet, and its size"""
    from bpy_extras.object_utils import world_to_camera_view as wv
    s = bpy.context.scene; bpy.context.view_layer.update(); a = wv(s, CAM, Vector((x, y, z))); b = wv(s, CAM, Vector((x + r * 1.13, y, z + r))); c = wv(s, CAM, Vector((x - r * 1.13, y, z + r)))
    return f'x {a.x * 100:.1f}% y {(1 - a.y) * 100:.1f}% w {(b.x - c.x) * 100:.1f}%'

# ---------------------------------------------------------------- the scenes
W, H = 960, 800
def stage():
    cyc(BLUE); w = mat('white', WHT, .5, .2); cyl(0, -1.2, 0, 2.7, .55, w, .12); ring(0, -1.2, .56, 2.35, .035, mat('y', YEL, .4, .3, .5))
    mic(1.55, -1.7, .55, 1.75, -.35, -.05)
    n = 0
    for R, m, r in ((4.6, 5, .92), (6.9, 5, .92)):
        for i in range(m):
            a = (i - (m - 1) / 2) / m * (2.35 if R < 5 else 1.75); x, y = math.sin(a) * R, -1.2 + math.cos(a) * R * .82; bubble(x, y, 0, r * (.94 + .1 * ((n * 7) % 5) / 5), look(x, y, 0, -1.2), mouth=.0 if n % 3 else .5); n += 1
    for sx in (-1, 1):
        for i in range(4): cyl(sx * (6.3 + i * .72), 5.4 + (i % 2) * .3, 0, .42, 11, mat('cur', '#1E46D8', .8, 0), .01, 32)
    light(1500); light(900, 1.6, (0, -7, 13), (0, -1.2, 0), '#FFE9B0'); camera(W, H, (0, .75, 1.75), 27, 23); return spot(0, -1.2, .55, 1.12)
def careers():
    cyc(ORG); w = mat('white', WHT, .5, .2); n, sw, sh = 5, 2.05, .82; x0 = -(n * sw) / 2
    for i in range(n): cube(x0 + sw * (i + .5), .2, 0, sw - .04, 2.5, sh * (i + 1), w, .09)
    for i in range(n - 1): bubble(x0 + sw * (i + .5), .1, sh * (i + 1), .84, .55 + .05 * i, mouth=.4 if i == 1 else 0)
    k = mat('ink', INK, .4, .3); fx = x0 + sw * n - .32; fz = sh * n; rod((fx, 1.05, fz), (fx, 1.05, fz + 2.9), .06, k); ball(fx, 1.05, fz + 2.95, .13, k)
    me = bpy.data.meshes.new('f'); vs = []; fs = []; N = 16
    for i in range(N + 1):
        u = i / N; yy = 1.05 + math.sin(u * 5) * .12 * u
        vs += [(fx - .05 - u * 1.7, yy, fz + 2.8 - u * .3), (fx - .05 - u * 1.7, yy, fz + 1.8 + u * .3)]
    for i in range(N): fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    me.from_pydata(vs, [], fs); f = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(f); f.modifiers.new('s', 'SOLIDIFY').thickness = .04; me.materials.append(k); smooth(f)
    light(1500); camera(W, H, (0, .2, 3.35), 29.5, 17); return spot(x0 + sw * (n - .5), .1, sh * n, .92)
def startups():
    cyc(PNK); r = 1.06; w = mat('white', WHT, .5, .2); cyl(0, 0, 0, 5.2, .3, w, .1)
    for l, c in ((0, 4), (1, 3), (2, 2)):
        for i in range(c): x = (i - (c - 1) / 2) * r * 2.28; bubble(x, .12 * l, .3 + l * r * 1.92, r, x * -.05, tilt=-.06, mouth=.5 if (l + i) % 3 == 1 else 0, blink=(l == 0 and i == 2))
    for x, y, s in ((-6.2, 2.6, .9), (6.3, 1.6, .9)): bubble(x, y, 0, s, look(x, y, 0, 0, .5), mouth=.6)
    light(1500); camera(W, H, (0, 0, 4.35), 31.5, 15); return spot(0, .36, .3 + 3 * r * 1.92, 1.1)
def wellbeing():
    cyc(PUR); w = mat('white', WHT, .55, .1); cyl(0, 0, 0, 5.5, .12, mat('rug', '#C9C6FA', .95, 0), .05); ring(0, 0, .13, 5.0, .05, mat('rl', PUR, .8, 0)); ring(0, 0, .13, 3.0, .04, mat('rl', PUR, .8, 0))
    N = 9; front = None
    for i in range(N):
        a = -math.pi / 2 + i / N * 2 * math.pi; x, y = math.cos(a) * 3.95, math.sin(a) * 3.95; cyl(x, y, .12, .98, .26, mat('cush' + str(i % 3), [YEL, PNK, WHT][i % 3], .8, 0), .12)
        if i == 0: front = (x, y); continue
        side = math.copysign(1, x) if abs(x) > .3 else 0; face = look(x, y, 0, 0, .62) if y > 0 else -side * .95; bubble(x, y, .38, .9, face, mouth=.4 if i % 4 == 1 else 0, blink=i == 5)
    k = mat('ink', INK, .4, .3); cyl(0, 0, .12, .5, .16, k, .05); ball(0, 0, .86, .58, mat('lamp', '#FFD766', .4, 0, .75), (1, 1, 1.05)); light(38, .8, (0, 0, 3.2), (0, 0, 0), '#FFD98A')
    light(1150); camera(W, H, (0, -.2, 1.0), 29, 33); return spot(front[0], front[1], .38, .96)

SW, SH = 760, 600
def hi():
    catcher(); k = mat('ink', INK, .3, .6); cube(1.15, .9, .1, 3.3, .42, 5.5, k, .3, (0, 0, -.16)); s = cube(1.12, .66, .36, 2.9, .06, 4.95, mat('scr', '#EAF0FF', .4, .2, .25), .2, (0, 0, -.16))
    for (x, z, w_, c) in ((.7, 4.25, 1.7, '#FFFFFF'), (1.55, 3.45, 1.6, BLUE), (.75, 2.65, 1.75, '#FFFFFF'), (1.6, 1.85, 1.45, YEL)): cube(x + .02, .5 - (x - 1.1) * .16, z, w_, .16, .56, mat('m' + c, c, .45, .3), .07 if False else .2, (0, 0, -.16))
    bubble(3.75, -.55, 0, .95, -.5, mouth=.7); light(1100); camera(SW, SH, (.6, 0, 2.6), 25.5, 15); return spot(-2.35, -.6, 0, 1.1)
def circle():
    catcher(); w = mat('white', WHT, .5, .2); cyl(0, 0, 0, .5, 1.05, mat('leg', '#C9D3F7', .5, .2), .05); cyl(0, 0, 1.05, 2.05, .2, w, .09)
    for x, y, c in ((-.7, .3, BLUE), (.75, -.1, ORG), (.05, .95, PNK)): cyl(x, y, 1.25, .2, .36, mat('cup' + c, c, .4, .4), .04)
    for i, a in enumerate((18, 62, 118, 162)): t = math.radians(a); x, y = math.cos(t) * 3.35, math.sin(t) * 2.9 - .15; bubble(x, y, 0, .98, look(x, y, 0, -.5, .7) if y > 1 else -math.copysign(.75, x), mouth=.5 if i == 1 else 0)
    light(1100); camera(SW, SH, (0, 0, 1.35), 22.5, 24); return spot(0, -3.0, 0, 1.0)
def turn():
    catcher(); k = mat('ink', INK, .35, .5); f = mat('face', WHT, .4, .4); rx = (math.pi / 2 - .06, 0, 0); zc = 3.0
    for r, d, m, y in ((2.75, .8, mat('case', BLUE, .35, .6), 1.6), (2.35, .1, f, 1.17)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=r, depth=d, location=(.75, y, zc), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = .12; b.segments = 5; b.limit_method = 'ANGLE'; smooth(o)
    for i in range(12):
        a = i / 12 * 2 * math.pi; q = i % 3 == 0; p = lambda R: (.75 + math.sin(a) * R, 1.08, zc + math.cos(a) * R); rod(p(1.7 if q else 1.88), p(2.08), .055 if q else .035, k)
    rod((.75, 1.02, zc), (.75, 1.02, zc + 1.55), .075, mat('hand', ORG, .4, .4)); ball(.75, 1.0, zc, .17, k); cyl(.75, 1.6, zc + 2.7, .34, .5, k, .06); cyl(.75, 1.6, zc + 3.18, .62, .3, mat('btn', YEL, .4, .5), .08)
    mic(-1.05, -1.2, 0, 1.9, -.38, -.1); bubble(3.7, -.7, 0, .92, -.6, mouth=.0); light(1100); camera(SW, SH, (.4, 0, 2.95), 26.5, 13); return spot(-2.45, -1.25, 0, 1.08)
def up():
    catcher(); w = mat('white', WHT, .5, .2); b = mat('num', BLUE, .4, .4); D = 2.3
    for x, h, n in ((-2.45, 1.45, '2'), (0, 2.25, '1'), (2.45, .95, '3')): cube(x, 0, 0, 2.42, D, h, w, .12); text(n, x, -D / 2 - .02, h / 2, .95 if h > 1 else .75, b)
    bubble(-2.45, 0, 1.45, .92, .3, mouth=.4); bubble(2.45, 0, .95, .92, -.35, mouth=.6)
    random.seed(4)
    for i in range(26):
        c = [YEL, PNK, ORG, BLUE, PUR][i % 5]; x, z = random.uniform(-4.1, 4.1), random.uniform(3.3, 5.6)
        if abs(x) < 1.7: continue
        cube(x, random.uniform(-1, 1.4), z, .3, .05, .17, mat('cf' + c, c, .5, .2), .012, (random.uniform(0, 3), random.uniform(0, 3), random.uniform(0, 3)))
    light(1100); camera(SW, SH, (0, 0, 2.75), 25, 13); return spot(0, 0, 2.25, 1.05)

def lamp(on):
    catcher(); k = mat('ink', INK, .35, .5); cyl(0, 0, 0, 1.0, .18, k, .07); rod((0, 0, .18), (0, 0, 6.6), .075, k)
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=1.75, radius2=1.0, depth=1.9, end_fill_type='NOTHING', location=(0, 0, 7.1)); o = bpy.context.object; o.modifiers.new('s', 'SOLIDIFY').thickness = .06; smooth(o)
    o.data.materials.append(mat('shade' + str(on), '#FFD66B' if on else '#7D86B4', .6, .1, (.55 if on else 0))); ball(0, 0, 6.75, .42, mat('bulb' + str(on), '#FFF4CF' if on else '#5B628C', .3, .2, 9 if on else 0))
    if on: light(420, 1.2, (0, -.2, 6.1), (0, -.4, 0), '#FFD98A'); light(700)
    else: bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .22; light(330, 6, (-5, -9, 12), (0, 0, 4), '#9FB4FF')
    camera(420, 900, (0, 0, 3.95), 30, 9); return spot(.95, -.2, 6.1, .1)
def lampon(): return lamp(True)
def lampoff(): return lamp(False)
def one(col, mouth=0, blink=False, yaw=0):
    catcher(); bubble(0, 0, 0, 1, yaw, col=col, mouth=mouth, blink=blink)
    if col != WHT: bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .86, 1); bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .95
    light(1000 if col == WHT else 1250); camera(420, 400, (0, 0, 1.02), 27, 17, 215); return spot(0, 0, 0, 1)

# ---------------------------------------------------------------- the big ones: rooms you look into across the whole page, the path, and the map
RW, RH = 2480, 1160
def wide(tgt, dist, elev, lens, shift=.2, rise=0):
    camera(RW, RH, tgt, dist, elev, lens); CAM.data.shift_x = shift; CAM.data.shift_y = rise
def puff(x, y, z, k, m):
    for dx, dz, r in ((0, 0, .8), (.85, -.1, .6), (-.85, -.12, .62), (.35, .38, .6), (-.4, .34, .55)): ball(x + dx * k, y, z + dz * k, r * k, m)
def bulbs(p, q, n, sag, r, cols, e=2.2):
    p, q = Vector(p), Vector(q); k = mat('ink', INK, .35, .5); last = None
    for i in range(n + 1):
        t = i / n; v = p.lerp(q, t); v.z -= math.sin(t * math.pi) * sag
        if last is not None: rod(last, v, .022, k)
        if 0 < i < n: ball(v.x, v.y, v.z - r * 1.2, r, mat('bulb' + str(i % len(cols)), cols[i % len(cols)], .3, .2, e))
        last = v.copy()
def stagew():
    cyc(BLUE); w = mat('white', WHT, .5, .2); cyl(0, -1.2, 0, 2.9, .62, w, .12); ring(0, -1.2, .63, 2.5, .035, mat('y', YEL, .4, .3, .5))
    for i in range(16):
        a = i / 16 * 2 * math.pi; ball(math.cos(a) * 2.93, -1.2 + math.sin(a) * 2.93, .3, .13, mat('foot', '#FFE08A', .3, 0, 2.6))
    mic(1.6, -1.7, .62, 1.75, -.35, -.05); n = 0
    for R, m, r, sp in ((4.9, 5, .92, 2.2), (7.0, 7, .92, 2.1), (9.0, 8, .9, 1.9)):
        for i in range(m):
            a = (i - (m - 1) / 2) / m * sp; x, y = math.sin(a) * R, -1.2 + math.cos(a) * R * .8
            if abs(x) > 5.9: continue
            bubble(x, y, 0, r * (.94 + .1 * ((n * 7) % 5) / 5), look(x, y, 0, -1.2), mouth=.0 if n % 3 else .5, blink=n % 7 == 4); n += 1
    c = mat('cur', '#1E46D8', .8, 0)
    for i in range(9): cyl(-8.6 - i * .74, 6.2 + (i % 2) * .34, 0, .44, 14, c, .01, 32)
    for i in range(7): cyl(8.4 + i * .74, 6.2 + (i % 2) * .34, 0, .44, 14, c, .01, 32)
    light(1900, 7, (-7, -10, 14)); light(1000, 1.6, (0, -7, 13), (0, -1.2, 0), '#FFE9B0'); wide((0, .75, 2.55), 27, 21, 40, .235); return spot(0, -1.2, .62, 1.16)
def careersw():
    cyc(ORG); w = mat('white', WHT, .5, .2); n, sw, sh = 6, 2.05, .8; x0 = -(n * sw) / 2
    for i in range(n): cube(x0 + sw * (i + .5), .2, 0, sw - .04, 2.7, sh * (i + 1), w, .09)
    for i in range(n - 1): bubble(x0 + sw * (i + .5), .1, sh * (i + 1), .86, .5 + .06 * i, mouth=.5 if i in (1, 4) else 0, blink=i == 2)
    k = mat('ink', INK, .4, .3); fx = x0 + sw * n - .32; fz = sh * n; rod((fx, 1.05, fz), (fx, 1.05, fz + 2.6), .06, k); ball(fx, 1.05, fz + 2.65, .13, k)
    me = bpy.data.meshes.new('f'); vs = []; fs = []; N = 16
    for i in range(N + 1):
        u = i / N; yy = 1.05 + math.sin(u * 5) * .12 * u; vs += [(fx - .05 - u * 1.6, yy, fz + 2.5 - u * .28), (fx - .05 - u * 1.6, yy, fz + 1.55 + u * .28)]
    for i in range(N): fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    me.from_pydata(vs, [], fs); f = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(f); f.modifiers.new('s', 'SOLIDIFY').thickness = .04; me.materials.append(k); smooth(f)
    c = mat('cloud', '#FFE3D2', .9, 0); puff(-5.2, 6, 6.2, .8, c); puff(-.6, 7.2, 8.1, .55, c)
    light(1900, 7, (-7, -10, 14)); wide((-1.0, .2, 4.1), 29.5, 15, 39, .255); return spot(x0 + sw * (n - .5), .1, sh * n, .94)
def startupsw():
    cyc(PNK); r = 1.04; w = mat('white', WHT, .5, .2); cyl(-1.6, 0, 0, 5.4, .3, w, .1); ox = -1.6
    for l, c in ((0, 4), (1, 3), (2, 2)):
        for i in range(c): x = ox + (i - (c - 1) / 2) * r * 2.28; bubble(x, .12 * l, .3 + l * r * 1.92, r, (x - ox) * -.05, tilt=-.06, mouth=.5 if (l + i) % 3 == 1 else 0, blink=(l == 0 and i == 2))
    # the thing they are building: a rocket on its pad
    X, Yr = 6.1, 1.9; k = mat('ink', INK, .4, .3); cyl(X, Yr, 0, 1.9, .28, w, .08); prof = [(0, 0), (.62, 0), (.98, .7), (1.12, 1.9), (1.05, 3.2), (.78, 4.3), (.36, 5.1), (0, 5.45)]
    vs = []; fs = []; M = 64
    for q, h in prof: vs += [(X + math.cos(a / M * 2 * math.pi) * q, Yr + math.sin(a / M * 2 * math.pi) * q, 1.0 + h) for a in range(M)]
    for j in range(len(prof) - 1): fs += [(j * M + a, j * M + (a + 1) % M, (j + 1) * M + (a + 1) % M, (j + 1) * M + a) for a in range(M)]
    me = bpy.data.meshes.new('r'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('r', me); bpy.context.collection.objects.link(o); me.materials.append(w); sb = o.modifiers.new('s', 'SUBSURF'); sb.levels = sb.render_levels = 2; smooth(o)
    ball(X, Yr - .92, 4.15, .5, mat('win', BLUE, .15, 1), (1, .45, 1)); ring(X, Yr - 1.0, 4.15, .5, .09, k, (math.pi / 2, 0, 0)); cy = mat('tip', YEL, .4, .5)
    for a in (-90, 30, 150): t = math.radians(a); cube(X + math.cos(t) * 1.25, Yr + math.sin(t) * 1.25, .55, 1.15, .2, 1.7, cy, .09, (0, 0, t))
    cyl(X, Yr, .55, .55, .5, k, .06)
    for x, y, z, c, q in ((3.4, -1.9, 0, BLUE, .2), (4.35, -2.2, 0, YEL, -.3), (3.85, -2.0, .82, ORG, .5)): cube(x, y, z, .82, .82, .82, mat('blk' + c, c, .45, .4), .1, (0, 0, q))
    bubble(3.0, 2.9, 0, .92, -.35, mouth=.5)
    light(1900, 7, (-7, -10, 14)); wide((-.1, 0, 4.15), 31.5, 14, 40, .25); return spot(ox, .36, .3 + 3 * r * 1.92, 1.06)
def wellbeingw():
    cyc(PUR); w = mat('white', WHT, .55, .1); cyl(0, 0, 0, 6.0, .12, mat('rug', '#C9C6FA', .95, 0), .05); ring(0, 0, .13, 5.5, .05, mat('rl', PUR, .8, 0)); ring(0, 0, .13, 3.1, .04, mat('rl', PUR, .8, 0)); N = 10; front = None
    for i in range(N):
        a = -math.pi / 2 + i / N * 2 * math.pi; x, y = math.cos(a) * 4.35, math.sin(a) * 4.35; cyl(x, y, .12, 1.0, .26, mat('cush' + str(i % 3), [YEL, PNK, WHT][i % 3], .8, 0), .12)
        if i == 0: front = (x, y); continue
        face = look(x, y, 0, 0, .62) if y > 0 else -math.copysign(1, x) * .95; bubble(x, y, .38, .92, face, mouth=.4 if i % 4 == 1 else 0, blink=i in (5, 8))
    k = mat('ink', INK, .4, .3); cyl(0, 0, .12, .55, .16, k, .05); ball(0, 0, .92, .62, mat('lamp', '#FFD766', .4, 0, .75), (1, 1, 1.05)); light(46, .8, (0, 0, 3.4), (0, 0, 0), '#FFD98A')
    for sx, h in ((-7.4, 5.3), (6.2, 5.3)): rod((sx, 5.2, 0), (sx, 5.2, h), .08, k); cyl(sx, 5.2, 0, .55, .18, k, .06); ball(sx, 5.2, h, .13, k)
    bulbs((-7.4, 5.2, 5.25), (6.2, 5.2, 5.25), 15, 1.15, .23, [YEL, '#FFF3C4', PNK])
    g = mat('leaf', '#5B58D6', .7, .1)
    for x, y, q in ((-6.9, 2.6, .9), (6.3, 3.0, .85)):
        cyl(x, y, 0, .62 * q, .9 * q, w, .1)
        for i in range(7): a = i / 7 * 2 * math.pi; o = ball(x + math.cos(a) * .55 * q, y + math.sin(a) * .55 * q, 1.75 * q + (i % 2) * .35, .62 * q, g, (.42, .42, 1.25)); o.rotation_euler = (math.sin(a) * -.55, math.cos(a) * .55, 0)
    light(1500, 7, (-7, -10, 14)); wide((0, 0, 2.3), 29, 25, 41.5, .248); return spot(front[0], front[1], .38, .98)

def shifted(f, dx, dy=0, dz=0):
    b = set(bpy.data.objects); f(); [setattr(o, 'location', o.location + Vector((dx, dy, dz))) for o in set(bpy.data.objects) - b if o.parent is None]
def path():
    """one long walk: phone, table, stopwatch, podium, joined by a single winding road"""
    global light, camera, catcher
    L, C, K = light, camera, catcher; X = (-13.5, -4.5, 4.5, 13.5); light = lambda *a, **k: None; camera = lambda *a, **k: None; catcher = lambda: None; sp = globals()['spot']; globals()['spot'] = lambda *a: None
    for f, x, y in ((hi, X[0], 0), (circle, X[1], .4), (turn, X[2], 0), (up, X[3], .2)): shifted(f, x, y, .16)
    light, camera, catcher = L, C, K; globals()['spot'] = sp; catcher()
    w = mat('road', '#FFFFFF', .6, .1); d = mat('dash', BLUE, .5, .2); N = 420; x0, x1 = -20.5, 18.2; mid = lambda x: -2.9 + .95 * math.sin((x + 13.5) / 9 * math.pi)
    def strip(a, b, hw, z, m, n):
        vs = []; fs = []
        for i in range(n + 1):
            x = a + (b - a) * i / n; e = .02; t = math.atan2(mid(x + e) - mid(x - e), 2 * e); nx, ny = -math.sin(t) * hw, math.cos(t) * hw; vs += [(x + nx, mid(x) + ny, z), (x - nx, mid(x) - ny, z)]
        fs = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; me = bpy.data.meshes.new('s'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); me.materials.append(m); return o
    o = strip(x0, x1, 1.28, .22, w, N); o.modifiers.new('s', 'SOLIDIFY').thickness = .16; b = o.modifiers.new('b', 'BEVEL'); b.width = .05; b.segments = 3; b.limit_method = 'ANGLE'
    x = x0 + .4
    while x < x1 - 1: strip(x, x + .62, .055, .232, d, 6); x += 1.15
    for x in X: cyl(x, .2, 0, 4.35, .16, w, .06)
    light(3300, 16, (-9, -14, 20)); ROAD = [x0 + (x1 - x0) * i / 48 for i in range(49)]; light(900, 10, (14, -10, 14)); W, H = 2560, 940; camera(W, H, (0, -.6, 2.35), 60, 21, 50); CAM.data.lens = 36 * 60 / 37.6; print('ROAD', [(x, mid(x)) and spot(x, mid(x), .22, 1.1) for x in ROAD])
    return ' | '.join(spot(x, y, z, r) for x, y, z, r in ((X[0] - 2.35, mid(X[0] - 2.35), .22, 1.1), (X[1], mid(X[1]), .22, 1.1), (X[2] - 2.35, mid(X[2] - 2.35), .22, 1.1), (X[3], .2, 2.41, 1.05)))
def india():
    import json, os
    D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'india.json'))); catcher(); w = mat('land', '#2F61FF', .5, .3); side = mat('side', '#1537A8', .5, .3)
    for i, P in enumerate(D['land']):
        cu = bpy.data.curves.new('l', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .05; cu.bevel_depth = 0; sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1)
        for q, (x, y) in zip(sp.points, P): q.co = (x, y, 0, 1)
        sp.use_cyclic_u = True; o = bpy.data.objects.new('l', cu); o.location = (0, 0, .36); bpy.context.collection.objects.link(o); cu.materials.append(w)
        u = o.copy(); u.data = cu.copy(); u.data.extrude = .13; u.data.bevel_depth = 0; u.data.materials.clear(); u.data.materials.append(side); u.location.z = .15; bpy.context.collection.objects.link(u)
    for n, (x, y) in D['cities'].items(): cyl(x, y, .43, .12, .03, mat('pin', WHT, .4, .3), .01, 48); ring(x, y, .45, .2, .02, mat('pin', WHT, .4, .3))
    light(1500, 8, (-6, -7, 13)); W, H = 1400, 1440; camera(W, H, (.1, -.15, 0), 30, 52, 85); CAM.data.lens = 36 * 30 / 11.9
    for n, (x, y) in D['cities'].items(): print('CITY', n, spot(x, y, .44, .1))
    return spot(0, 0, .44, 1)

# ---------------------------------------------------------------- partners: one street, a campus on the left, a shop on the right, students walking between them
def cap(x, y, z, r, yaw=0, tas=ORG):
    k = mat('ink', INK, .4, .3); t = z + r * 2.08; cyl(x, y, t - .16 * r, .6 * r, .34 * r, k, .04); cube(x, y, t + .16 * r, 1.55 * r, 1.55 * r, .11 * r, k, .03, (0, .06, yaw + .6))
    a = yaw + .6 - math.pi / 4; e = Vector((x + math.cos(a) * r * .98, y + math.sin(a) * r * .98, t + .26 * r)); m = mat('tas' + tas, tas, .5, .2); rod((x, y, t + .29 * r), e, .03, m); rod(e, e + Vector((0, 0, -.62 * r)), .035, m); ball(e.x, e.y, e.z - .66 * r, .09 * r, m)
def board(x, y, z, r, yaw=0):
    """a clipboard held up beside the face"""
    c, s_ = math.cos(yaw), math.sin(yaw); w = mat('paper', WHT, .6, .1); f = lambda u, v, h: (x + c * u - s_ * v, y + s_ * u + c * v, z + h)
    cube(*f(1.34 * r, -.82 * r, .34 * r), .86 * r, .09, 1.12 * r, mat('ink', INK, .4, .3), .05, (0, 0, yaw)); cube(*f(1.34 * r, -.9 * r, .4 * r), .72 * r, .05, .92 * r, w, .02, (0, 0, yaw)); cube(*f(1.34 * r, -.94 * r, 1.32 * r), .34 * r, .1, .16 * r, mat('clip', ORG, .4, .4), .03, (0, 0, yaw))
    for i in range(3): cube(*f(1.40 * r, -.95 * r, (.62 + i * .22) * r), .42 * r, .03, .07 * r, mat('ln', BLUE, .5, .1), .01, (0, 0, yaw)); cube(*f(1.10 * r, -.95 * r, (.61 + i * .22) * r), .1 * r, .03, .1 * r, mat('tick', ORG, .5, .1), .01, (0, 0, yaw))
def prism(x, y, z, w_, d, h, m):
    vs = [(-w_ / 2, -d / 2, 0), (w_ / 2, -d / 2, 0), (0, -d / 2, h), (-w_ / 2, d / 2, 0), (w_ / 2, d / 2, 0), (0, d / 2, h)]; me = bpy.data.meshes.new('p'); me.from_pydata(vs, [], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
    o = bpy.data.objects.new('p', me); o.location = (x, y, z); bpy.context.collection.objects.link(o); me.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = .07; b.segments = 4; return o
def street():
    cyc(BLUE); w = mat('white', WHT, .5, .2); k = mat('ink', INK, .35, .5); o_ = mat('org', ORG, .5, .3); lt = mat('lt', '#DDE5FF', .6, .1); X = -9.2
    # the campus
    for i in range(3): cube(X, 3.0 + i * .32, i * .4, 10.6 - i * .9, 5.4 - i * .64, .4, w, .06)
    cube(X, 4.4, 1.2, 8.2, 2.6, 4.3, lt, .06); cube(X, 3.06, 1.2, 1.7, .12, 2.7, k, .1)
    for sx in (-2.85, 2.85): cube(X + sx, 3.06, 2.0, 1.0, .12, 1.7, mat('gl', '#FFD98A', .3, .2, .7), .08)
    for i in range(6): cx = X - 3.7 + i * 1.48; cyl(cx, 2.3, 1.2, .3, 4.1, w, .04); cyl(cx, 2.3, 1.2, .42, .2, w, .04); cyl(cx, 2.3, 5.2, .42, .2, w, .04)
    cube(X, 3.4, 5.38, 9.2, 3.6, .55, w, .06); prism(X, 3.4, 5.93, 9.4, 3.6, 1.75, w); bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.5, depth=.2, location=(X, 1.6, 6.62), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(o_); smooth(bpy.context.object)
    rod((X, 3.4, 7.6), (X, 3.4, 9.7), .06, k); cube(X + .82, 3.4, 8.75, 1.55, .05, .88, o_, .02)
    P = [(-14.2, -.5, .92, .45, 1), (-12.0, -1.7, .98, .3, 1), (-6.3, -1.5, .97, -.3, 1), (-4.1, -.3, .92, -.4, 0)]
    for i, (x, y, r, a, c) in enumerate(P):
        z = 0 if y < .3 else 0; bubble(x, y, z, r, a, mouth=.5 if i % 3 == 0 else 0, blink=i == 2); c and cap(x, y, z, r, a, [ORG, PNK][i % 2])
    # the shop
    X = 9.4; cube(X, 4.2, 0, 9.6, 4.0, 5.9, w, .1); cube(X, 4.2, 5.8, 10.1, 4.4, .42, lt, .08); cube(X - 1.25, 2.16, .75, 6.0, .16, 3.0, mat('glass', '#FFE2A6', .25, .4, .85), .08); cube(X + 3.35, 2.16, 0, 1.75, .16, 3.75, k, .1); ball(X + 2.75, 2.02, 1.8, .1, mat('knob', '#FFD98A', .3, .4)); cube(X - 1.25, 2.06, .5, 6.4, .5, .28, lt, .06)
    for j, z in enumerate((.95, 2.3)):
        cube(X - 1.25, 2.0, z, 5.6, .12, .09, k, .02)
        for i in range(8): c = [BLUE, ORG, PNK, PUR, WHT][(i * 2 + j) % 5]; h = .55 + ((i * 5 + j * 3) % 4) * .13; cube(X - 3.75 + i * .71, 1.98, z + .09, .46, .22, h, mat('pr' + c, c, .45, .4), .05)
    n = 10; sw = 10.0 / n
    for i in range(n): m = o_ if i % 2 == 0 else w; cube(X - 5 + sw * (i + .5), 1.5, 4.15, sw - .01, 1.9, .14, m, .03, (.5, 0, 0)); bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=sw / 2 - .01, depth=.12, location=(X - 5 + sw * (i + .5), .66, 3.76), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(m); smooth(bpy.context.object)
    pk = mat('bag', PNK, .45, .4); cube(X, 3.0, 6.25, 1.9, .8, 2.0, pk, .12); ring(X, 2.9, 8.2, .5, .075, k, (math.pi / 2, 0, 0))
    for e in (-.36, .36): ball(X + e, 2.58, 7.35, .13, k, (1, .5, 1.3))
    Q = [(4.5, -.4, .92, .3, 0), (6.9, -1.7, .98, .15, 1), (12.7, -1.5, .95, -.35, 1), (15.2, -.3, .9, -.45, 0)]
    for i, (x, y, r, a, c) in enumerate(Q): bubble(x, y, 0, r, a, mouth=.5 if i == 1 else 0, blink=i == 2); c and board(x, y, 0, r, a * .4)
    # the road between them, and the ones already on their way
    ry = lambda x: -3.9 + .55 * math.sin(x * .33); rw = mat('road', '#FFFFFF', .6, .1); N = 200; vs = []; x0, x1 = -24, 24
    for i in range(N + 1): x = x0 + (x1 - x0) * i / N; vs += [(x, ry(x) + 1.02, .05), (x, ry(x) - 1.02, .05)]
    me = bpy.data.meshes.new('rd'); me.from_pydata(vs, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N)]); o = bpy.data.objects.new('rd', me); bpy.context.collection.objects.link(o); me.materials.append(rw)
    x = -23.5
    while x < 23: cube(x, ry(x), .05, .6, .1, .03, mat('dash', BLUE, .5, .2), .01, (0, 0, math.atan2(ry(x + .1) - ry(x), .1))); x += 1.25
    for x, r, a, b in ((-2.9, .92, .55, 0), (-.5, .96, .5, 1), (2.9, .92, .45, 0)): bubble(x, ry(x) + .1, .05, r, a, mouth=.5 if b else 0); b and board(x, ry(x) + .1, .05, r, .2)
    for x, y, h in ((-1.9, 5.6, 2.1), (.9, 6.6, 2.7), (3.0, 5.4, 1.8), (-16.6, 4.6, 2.3), (16.8, 5.0, 2.4)): rod((x, y, 0), (x, y, h), .13, w); ball(x, y, h + .9, 1.15 * h / 2.3, mat('tree', '#1E46D8', .8, .1), (1, 1, 1.15))
    c = mat('cloud', '#5B82FF', .9, 0); puff(-2.4, 8, 8.7, .8, c); puff(2.9, 8.3, 9.7, .5, c); puff(-17.5, 8, 9.4, .8, c); puff(17.6, 8, 9.9, .8, c)
    light(5200, 15, (-12, -18, 24)); light(900, 5, (9, -7, 9), (9, 1, 1), '#FFE3B0'); camera(2480, 1040, (0, 0, 3.75), 60, 13, 50); CAM.data.lens = 36 * 60 / 35.4
    print('ROADY', [(x, spot(x, ry(x), .05, 1.05)) for x in (-9.2, -6, -3, 0, 3, 6, 9.6)]); return 'college ' + spot(-9.1, -2.2, 0, 1.12) + ' | brand ' + spot(9.8, -2.4, 0, 1.12)

# ---------------------------------------------------------------- small pictures: what a partner gets, and the three faces you choose from on the first screen
def ico(f, z=1.12, lens=150):
    def g():
        catcher(); f(); light(1150); camera(420, 400, (0, 0, z), 27, 15, lens); return ''
    return g
def turned(x, y, z, r, d, m, rot): bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=d, location=(x, y, z), rotation=rot); o = bpy.context.object; o.data.materials.append(m); smooth(o); return o
def cone(x, y, z, a, b, d, m, rot=(0, 0, 0), open_=False):
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=a, radius2=b, depth=d, location=(x, y, z), rotation=rot, end_fill_type='NOTHING' if open_ else 'NGON'); o = bpy.context.object; o.data.materials.append(m); smooth(o)
    if open_: o.modifiers.new('s', 'SOLIDIFY').thickness = .07
    return o
def g_chapter():
    w = mat('white', WHT, .5, .2); k = mat('ink', INK, .35, .5); cube(0, 0, 0, 2.7, 1.7, .2, w, .05); cube(0, .15, .2, 2.2, 1.1, 1.05, mat('lt', '#AEBEFF', .6, .1), .04); cube(0, -.42, .2, .46, .1, .78, k, .05)
    for i in (-.95, -.45, .45, .95): cyl(i, -.62, .2, .13, 1.05, w, .02)
    cube(0, 0, 1.25, 2.6, 1.7, .18, w, .05); prism(0, 0, 1.43, 2.6, 1.7, .62, w); rod((0, 0, 1.95), (0, 0, 2.75), .04, k); cube(.38, 0, 2.32, .7, .04, .4, mat('org', ORG, .5, .3), .02)
def g_project(): board(-2.55, 1.56, -.6, 1.9, 0)
def g_intern():
    b = mat('case', BLUE, .4, .5); k = mat('ink', INK, .35, .5); ring(0, 0, 1.72, .42, .1, k, (math.pi / 2, 0, 0)); cube(0, 0, .1, 2.5, .85, 1.6, b, .2); cube(0, 0, .86, 2.54, .89, .1, k, .03); cube(0, -.46, .7, .4, .12, .42, mat('y', YEL, .4, .5), .07)
def g_trophy():
    y = mat('gold', YEL, .3, .7); k = mat('ink', INK, .35, .5); cyl(0, 0, 0, .78, .3, k, .07); cyl(0, 0, .3, .17, .62, y, .02); [ring(s * .98, 0, 1.68, .36, .085, y, (math.pi / 2, 0, 0)) for s in (-1, 1)]; cone(0, 0, 1.6, .5, .98, 1.35, y); ball(0, 0, .98, .5, y, (1, 1, .55)); ring(0, 0, 2.27, .95, .08, y); turned(0, -.86, 1.66, .28, .1, mat('white', WHT, .5, .2), (math.pi / 2 - .3, 0, 0))
def g_audit():
    k = mat('ink', INK, .35, .5); turned(-.25, .12, 1.55, .92, .05, mat('glass', '#DCE6FF', .15, .8, .25), (math.pi / 2, 0, 0)); ring(-.25, 0, 1.55, .92, .15, k, (math.pi / 2, 0, 0)); rod((.44, 0, .86), (1.2, 0, .1), .19, mat('org', ORG, .4, .5)); cube(-.25, -.1, 1.12, .72, .2, .74, mat('bag', PNK, .45, .4), .07); ring(-.25, -.1, 1.88, .18, .04, k, (math.pi / 2, 0, 0)); [ball(-.25 + e, -.22, 1.55, .055, k, (1, .5, 1.3)) for e in (-.13, .13)]
def g_research():
    for x, h, c in ((-.9, .95, BLUE), (0, 1.6, ORG), (.9, 2.3, PNK)): cube(x, 0, 0, .72, .72, h, mat('bar' + c, c, .45, .4), .12); [ball(x + e, -.38, h - .36, .055, mat('ink', INK, .35, .5), (1, .5, 1.35)) for e in (-.13, .13)]
def g_launch():
    o_ = mat('org', ORG, .4, .5); w = mat('white', WHT, .45, .3); k = mat('ink', INK, .35, .5); t = (0, math.pi / 2 - .22, .5); cone(-.35, -.1, 1.45, 1.02, .34, 1.55, o_, (0, math.pi / 2 - .22, .38), True); turned(.62, .28, 1.68, .37, .62, w, (0, math.pi / 2 - .22, .38)); rod((.5, .22, 1.4), (.72, .26, .5), .13, k)
    for x, z in ((-1.55, 2.3), (-1.75, 1.35), (-1.45, .5)): pass
def g_comp():
    w = mat('white', WHT, .5, .2); b = mat('num', BLUE, .4, .4)
    for x, h, n in ((-.92, .85, '2'), (0, 1.35, '1'), (.92, .55, '3')): cube(x, 0, 0, .9, 1.1, h, w, .07); text(n, x, -.57, h / 2, .55 if h > .6 else .4, b)
    bubble(0, 0, 1.35, .62, .1, col=YEL)
def f_mic(): bubble(-.12, 0, 0, 1, .12, col=YEL, mouth=1); mic(1.12, -.75, 0, 1.35, -.3, -.05)
def f_cap(): bubble(0, 0, 0, 1, .12, mouth=.5); cap(0, 0, 0, 1, .12, ORG)
def f_clip(): bubble(-.3, 0, 0, 1, .12); board(-.3, 0, 0, 1, .05)

S = {'g_chapter': ico(g_chapter), 'g_project': ico(g_project), 'g_intern': ico(g_intern, .98), 'g_trophy': ico(g_trophy), 'g_audit': ico(g_audit, 1.2), 'g_research': ico(g_research), 'g_launch': ico(g_launch, 1.35), 'g_comp': ico(g_comp, 1.25), 'f_mic': ico(f_mic, 1.12, 172), 'f_cap': ico(f_cap, 1.3, 172), 'f_clip': ico(f_clip, 1.05, 172), 'street': street, 'stagew': stagew, 'careersw': careersw, 'startupsw': startupsw, 'wellbeingw': wellbeingw, 'path': path, 'india': india, 'stage': stage, 'careers': careers, 'startups': startups, 'wellbeing': wellbeing, 'hi': hi, 'circle': circle, 'turn': turn, 'up': up, 'lampon': lampon, 'lampoff': lampoff,
     'you': lambda: one(YEL), 'youblink': lambda: one(YEL, blink=True), 'youtalk': lambda: one(YEL, mouth=1),
     'w0': lambda: one(WHT, yaw=.35), 'w1': lambda: one(WHT, yaw=.12, mouth=.6), 'w2': lambda: one(WHT), 'w3': lambda: one(WHT, yaw=-.14, mouth=.4), 'w4': lambda: one(WHT, yaw=-.35)}
for n in (S if WANT == 'all' else WANT.split(',')):
    MATS.clear(); s = reset(); info = S[n](); s.render.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); print('SPOT', n, info, flush=True)
