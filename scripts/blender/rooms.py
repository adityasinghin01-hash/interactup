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

S = {'stage': stage, 'careers': careers, 'startups': startups, 'wellbeing': wellbeing, 'hi': hi, 'circle': circle, 'turn': turn, 'up': up, 'lampon': lampon, 'lampoff': lampoff,
     'you': lambda: one(YEL), 'youblink': lambda: one(YEL, blink=True), 'youtalk': lambda: one(YEL, mouth=1),
     'w0': lambda: one(WHT, yaw=.35), 'w1': lambda: one(WHT, yaw=.12, mouth=.6), 'w2': lambda: one(WHT), 'w3': lambda: one(WHT, yaw=-.14, mouth=.4), 'w4': lambda: one(WHT, yaw=-.35)}
for n in (S if WANT == 'all' else WANT.split(',')):
    MATS.clear(); s = reset(); info = S[n](); s.render.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); print('SPOT', n, info, flush=True)
