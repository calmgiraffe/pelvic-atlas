import * as T from './three.js'
import { parts, abdomen } from './content.js'
const $ = (id) => document.getElementById(id)
const canvas = $('model'),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2600),
    scene = new T.Scene()
const v = (...args) => new T.Vector3(...args),
    rad = Math.PI / 180,
    clamp = T.MathUtils.clamp
let renderer,
    meshes = [],
    w,
    h,
    size,
    yaw,
    pitch,
    view,
    zoom = 1,
    center = v(),
    pan = v(),
    active,
    points = new Map(),
    previous,
    spread,
    ret = false
const plane = new T.Plane(v(-1, 0, 0), 0)
const presets = [
    [-16, 49],
    [0, 0],
    [90, 0],
    [180, 0],
    [0, 89.99],
    [0, -89.99],
    [90, 0],
]
const hemi = new T.HemisphereLight(0xfffaff, 0xe8c3bf, 1.48)
scene.add(hemi, camera)
for (const [x, y, z, pow, color] of [
    [-320, 530, 400, 2.12, 0xfff5ed],
    [400, 180, -380, 1.95, 0xfffaff],
    [90, 20, 360, 0.38, 0xe8f7ff],
]) {
    const light = new T.DirectionalLight(color, pow)
    light.position.set(x, y, z)
    camera.add(light, light.target)
    light.target.position.z = -1
}

/**
 * Load the meshes and keep a copy of each mesh's original vertex positions in base.
 * Save the callback from app.js as active so draw() can read the current animation state.
 */
export async function init(api) {
    active = api
    const assets = await Promise.all(
        ['anatomy.bin', 'parts.json', 'female.bin', 'female.json', 'abdomen.bin', 'abdomen.json'].map(
            async (path) => {
                const r = await fetch('./' + path)
                if (!r.ok) throw Error(path)
                return path.endsWith('bin') ? r.arrayBuffer() : r.json()
            },
        ),
    )
    for (let group of [0, 1, 2]) {
        const [data, list] = assets.slice(group * 2, group * 2 + 2)
        let off = 0
        for (let [name, id, n, len] of list) {
            let arr = new Int16Array(data, off, n * 4),
                idx = new Uint16Array(data, off + n * 8, len)
            off += n * 8 + len * 2
            let g = new T.BufferGeometry(),
                pos = new Float32Array(n * 3),
                colors = new Float32Array(n * 3)
            for (let i = 0; i < n; i++) {
                const x = (pos[i * 3] = arr[i * 4] / 80),
                    y = (pos[i * 3 + 1] = arr[i * 4 + 1] / 80),
                    z = (pos[i * 3 + 2] = arr[i * 4 + 2] / 80)
                let ao = arr[i * 4 + 3] / 10000
                let val = Math.pow(ao, id === 0 ? 1.7 : 1.18)
                if (id === 12) val *= 0.978 + 0.04 * Math.sin(x * 1.52 + y * 0.05)
                if (id === 13 || id === 14)
                    val *=
                        0.982 + 0.05 * Math.sin((Math.abs(x) + (id === 14 ? -y : y) * 0.65 - z * 0.52) * 1.25)
                if (id === 1) val *= 0.96 + 0.085 * Math.sin((Math.abs(x) + 0.19 * z) * 1.9)
                if (id === 0) val *= 0.97 + 0.04 * Math.sin(x * 0.36 + z * 0.12) * Math.cos(y * 0.51)
                colors.set([val, val * (0.91 + 0.09 * ao), val * (0.86 + 0.14 * ao)], i * 3)
            }
            g.setIndex(new T.BufferAttribute(idx, 1))
            g.setAttribute('position', new T.BufferAttribute(pos, 3))
            g.setAttribute('color', new T.BufferAttribute(colors, 3))
            g.computeVertexNormals()
            let m = new T.Mesh(
                g,
                new T.MeshStandardMaterial({
                    color: parts[id][2],
                    roughness: id === 0 ? 0.76 : 0.53,
                    vertexColors: true,
                    side: T.DoubleSide,
                }),
            )
            m.userData = { id, name, group, base: pos.slice() }
            scene.add(m)
            meshes.push(m)
        }
    }
    let gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
    if (gl) {
        renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
        renderer.localClippingEnabled = true
        renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    } else {
        renderer = (await import('./software.js')).fallback(canvas, meshes, plane)
    }
    new ResizeObserver(resize).observe($('surface'))
    resize()
    events()
    $('load').hidden = true
}
function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    draw()
}

/** Fit the visible anatomy in the camera view. Passing keep = true preserves rotation and zoom. */
export function frame(i = 0, keep = false) {
    if (!active) return
    const s = active(),
        a = s.alpha
    if (!keep) {
        view = i
        ;[yaw, pitch] = presets[view]
        pan.set(0, 0, 0)
        zoom = 1
    }
    let full = a[5] > 0 || abdomen.some((k) => a[k] > 0) || a[7] > 0
    if (i === 0 && !keep && abdomen.some((k) => a[k] > 0.2)) {
        yaw = -24
        pitch = 7
    }
    const solo = a.filter((x) => x > 0).length === 1 ? a.findIndex((x) => x > 0) : -1
    const centers = [
        [0, 0, -18, 284],
        [0, -61, -29, 140],
        [0, -33, 5, 116],
        [0, -35, -44, 148],
        [0, -87, -43, 36],
        [0, 252, 10, 310],
        [0, 150, 8, 495],
        [0, 146, -27, 205],
    ]
    if (s.female) {
        centers[0] = [0, 0, -16, 310]
        centers[2] = [0, -54, 25, 112]
        centers[7] = [0, 166, -33, 250]
        centers.push(
            [0, s.mode === 4 ? -33 : -16, -1, s.mode === 4 ? 132 : 91],
            [0, -64, -14, 110],
            [0, 11, 10, 160],
            [0, 11, 10, 160],
        )
    }
    centers[12] = [0, 154, 83, 457]
    centers[13] = [0, 143, 35, 453]
    centers[14] = [0, 171, 35, 473]
    let box =
        solo >= 0
            ? centers[solo]
            : full
              ? [0, 132, 0, 532]
              : a[0] === 0
                ? [0, -36, -28, 174]
                : [0, 2, -18, 280]
    if (solo < 0 && a.every((opacity, k) => !opacity || abdomen.includes(k))) box = [0, 161, 27, 484]
    if (solo < 0 && !full && s.mode === 3 && a[0] > 0 && a[0] < 0.5) box = [0, -3, -25, 257]
    if (s.female && solo < 0 && !full) {
        if (a[0]) box = [0, 0, -14, view === 6 ? 257 : 310]
        else box = [0, -40, -12, view === 6 || view === 2 ? 166 : 194]
    }
    center.set(...box.slice(0, 3))
    spread = box[3]
    if (keep) pan.set(0, 0, 0)
    updateMaterials()
    draw()
}

/** Apply the opacity from alpha[id] to each mesh and hide layers outside the selected model. */
function updateMaterials() {
    let a = active().alpha
    for (let m of meshes) {
        let i = m.userData.id,
            mat = m.material,
            opacity = a[i]
        const familyOK = [0, 1, 2, 7].includes(i) ? m.userData.group === +active().female : true
        m.visible = opacity > 0 && familyOK
        mat.transparent = opacity < 1
        mat.opacity = opacity
        mat.depthWrite = !mat.transparent
        mat.side = mat.transparent ? T.FrontSide : T.DoubleSide
        mat.clippingPlanes = view === 6 && [0, 1, 5, 7, ...abdomen].includes(i) ? [plane] : []
        mat.needsUpdate = true
        m.renderOrder = i >= 12 ? i - 6 : i === 6 ? 5 : i === 0 ? 4 : 0
    }
}

export function refresh() {
    if (!active) return
    updateMaterials()
    draw()
}

/**
 * Return the new [x, y, z] for one vertex of part id using the pose s from adjust().
 * To trace peak inhalation, use s = [0, 1, 0, 0]. The pelvic floor (id 1) uses
 * shift = -8. The diaphragm (id 5) uses breath directly to lower y by up to 31 model units.
 */
function deform(id, x, y, z, s) {
    let [lift, breath, pressure, release] = s
    const shift = lift * 15 - breath * 8 - pressure * 8 - release * 5
    // Localized, illustrative displacements. The three scenarios are independent.
    const kind = s[4],
        amount = s[5]
    if (amount) {
        const gaussian = (q, r) => Math.exp(-((q / r) ** 2))
        if (kind === 0) {
            if (id === 2) {
                const w = gaussian(y + 48, 21) * gaussian(z - 1, 24) * amount
                z -= 17 * w
                y -= 16 * w
            }
            if (id === 9) {
                const w = gaussian(y + 64, 19) * amount
                z -= 15 * w * (0.7 + 0.3 * clamp((z + 20) / 16, 0, 1))
                y -= 6 * w
            }
        }
        if (kind === 1) {
            if (id === 8 || id === 10 || id === 11) {
                const theta = 0.66 * amount,
                    dy = y + 33,
                    dz = z + 17
                y = -33 + dy * Math.cos(theta) + dz * Math.sin(theta) - 42 * amount
                z = -17 + dz * Math.cos(theta) - dy * Math.sin(theta) + 6 * amount
            }
            if (id === 9) {
                const w = clamp((y + 102) / 70, 0, 1) * amount
                y -= 42 * w
                z += 6 * w
                x *= 1 + 0.12 * w
            }
            if (id === 2) {
                z += amount * 4 * gaussian(y + 46, 24)
            }
        }
        if (kind === 2) {
            if (id === 3) {
                const w = gaussian(y + 59, 17) * gaussian(z + 32, 22) * amount
                z += 28 * w
                y -= 5 * w
            }
            if (id === 9) {
                const w = gaussian(y + 64, 17) * amount
                z += 12 * w * (0.43 + 0.57 * clamp((-z - 2) / 15, 0, 1))
                y -= 3 * w
            }
        }
    }
    if (id === 8 || id === 9 || id === 10 || id === 11) {
        y += shift * 0.53
        z += lift * 1.8
    }
    if (id === 1) {
        let f = Math.max(0, 1 - Math.pow(Math.abs(x) / 49, 1.6)) * clamp((-y - 25) / 48, 0, 1)
        y += shift * f
        x *= 1 + (0.16 * release - 0.26 * lift + 0.08 * breath) * f
        z += (lift * 4 - release * 4) * f
    }
    if (id === 2) {
        y += shift * 0.62
        z += lift * 2
    }
    if (id === 3 || id === 4) {
        const f = Math.exp(-Math.pow((y + 75) / 21, 2))
        z -= f * (release * 9 - lift * 3)
        y += shift * 0.46 * clamp((10 - y) / 50, 0, 1)
        x *= 1 + f * (0.34 * release - 0.15 * lift)
    }
    if (id === 5) y -= breath * 31 * clamp((y - 160) / 160, 0, 1)
    if (id === 6 || id >= 12) {
        let f = clamp((y + 50) / 120, 0, 1) * clamp((360 - y) / 80, 0, 1)
        x *= 1 + 0.045 * breath * f
        z += f * (breath * 11 - pressure * 6) * clamp(z / 75, 0, 1)
    }
    return [x, y, z]
}

let last = ''

/**
 * Read the current pose via active() and update visible meshes whose motion changed.
 * Each step of three reads one original x, y, z triple from base. Starting from base
 * keeps movement from accumulating across frames. renderer.render() displays the result.
 */
export function draw() {
    if (!renderer || !w || !spread) return
    let s = active(),
        pose = s.pose
    let key = s.female + ':' + pose.join(',') + s.alpha.map((x) => +!!x).join('')
    if (last !== key) {
        last = key
        for (let m of meshes) {
            let { id, base } = m.userData
            if (!m.visible || id === 0 || id === 7) continue
            let motion = id === 5 || id === 6 || id >= 12 ? pose.slice(1, 3).join(',') : pose.join(',')
            if (m.userData.motion === motion) continue
            m.userData.motion = motion
            let a = m.geometry.attributes.position
            for (let i = 0; i < base.length; i += 3) {
                const p = deform(id, base[i], base[i + 1], base[i + 2], pose)
                a.array[i] = p[0]
                a.array[i + 1] = p[1]
                a.array[i + 2] = p[2]
            }
            a.needsUpdate = true
            m.geometry.computeBoundingSphere()
            if (
                id === 2 ||
                id === 3 ||
                id === 9 ||
                m.userData.wasPro ||
                (pose.length > 4 && id >= 8 && id < 12)
            )
                m.geometry.computeVertexNormals()
            m.userData.wasPro = pose.length > 4 && id >= 8 && id < 12
        }
    }
    let full = spread >= 400
    size = (Math.min(w * (full ? 1.38 : w < 600 ? 0.85 : 0.73), h * 0.96) / spread) * zoom
    camera.left = -w / 2 / size
    camera.right = -camera.left
    camera.top = h / 2 / size
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    const eye = v(
        Math.sin(yaw * rad) * Math.cos(pitch * rad),
        Math.sin(pitch * rad),
        Math.cos(yaw * rad) * Math.cos(pitch * rad),
    )
    let target = center.clone().add(pan)
    camera.position.copy(eye).multiplyScalar(1200).add(target)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
    axes()
    labels(s)
}
function axes() {
    const ctx = $('axis').getContext('2d')
    ctx.clearRect(0, 0, 180, 180)
    let all = [
        ['L', '#ba5962', 1, 0, 0],
        ['R', '#ba5962', -1, 0, 0],
        ['S', '#188b81', 0, 1, 0],
        ['I', '#188b81', 0, -1, 0],
        ['A', '#517bb5', 0, 0, 1],
        ['P', '#517bb5', 0, 0, -1],
    ].map(([l, c, ...a]) => [l, c, v(...a).transformDirection(camera.matrixWorldInverse)])
    for (let [l, c, d] of all.sort((a, b) => b[2].z - a[2].z)) {
        if (Math.abs(d.z) > 0.91 || d.z < -0.45) continue
        ctx.globalAlpha = d.z < -0.1 ? 0.5 : 1
        ctx.lineWidth = 3
        ctx.strokeStyle = c
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.moveTo(90, 90)
        ctx.lineTo(90 + 45 * d.x, 90 - 45 * d.y)
        ctx.stroke()
        ctx.font = 'bold 24px Inter, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(l, 90 + 63 * d.x, 90 - 63 * d.y)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = '#677986'
    ctx.beginPath()
    ctx.arc(90, 90, 6, 0, Math.PI * 2)
    ctx.fill()
}
// Bind callouts to a visible surface vertex. Reject points behind opaque layers.
let placements = {},
    placeKey = ''
function attach(anchors, ids) {
    let result = {}
    if (!ids.length) return result
    const r = camera.matrixWorldInverse.elements,
        scale = Math.max(0.08, Math.min(1, size * 0.16))
    const W = 240,
        D = 240
    let depth = new Float32Array(W * D).fill(-1e5),
        who = new Int8Array(W * D).fill(-1)
    const list = []
    for (const m of meshes) {
        if (!m.visible) continue
        const id = m.userData.id,
            a = m.geometry.attributes.position.array,
            clip = m.material.clippingPlanes.length
        const pos = new Float32Array(a.length)
        for (let i = 0; i < a.length; i += 3) {
            const x = a[i],
                y = a[i + 1] - center.y,
                z = a[i + 2] - center.z
            if (clip && x > 0) {
                pos[i] = -1
                continue
            }
            const u = (pos[i] = Math.floor(120 + scale * (r[0] * x + r[4] * y + r[8] * z))),
                b = (pos[i + 1] = Math.floor(120 + scale * (r[1] * x + r[5] * y + r[9] * z))),
                d = (pos[i + 2] = r[2] * x + r[6] * y + r[10] * z)
            if (m.material.opacity < 0.55 || u < 1 || u >= W - 1 || b < 1 || b >= D - 1) continue
            for (let j = -1; j <= 1; j++)
                for (let k = -1; k <= 1; k++) {
                    let key = (b + j) * W + u + k
                    if (depth[key] < d) {
                        depth[key] = d
                        who[key] = id
                    }
                }
        }
        if (ids.includes(id)) list.push([m, pos])
    }
    let score = {}
    for (let [m, p] of list) {
        const { id, base } = m.userData
        let [ax, ay, az] = anchors[id]
        if (view === 6) ax = -Math.abs(ax)
        if (id === 1 && view === 5) {
            ax = 24
            ay = -81
            az = -33
        }
        for (let i = 0; i < p.length; i += 3) {
            const u = p[i],
                b = p[i + 1],
                d = p[i + 2],
                k = u + b * W
            if (u < 2 || u >= W - 2 || b < 2 || b >= D - 2 || (depth[k] > d + 3 && who[k] !== id)) continue
            let cost = (base[i] - ax) ** 2 + (base[i + 1] - ay) ** 2 + (base[i + 2] - az) ** 2 - d * 7
            if (m.material.opacity >= 0.55) {
                for (let q = -2; q <= 2; q++)
                    for (let j = -2; j <= 2; j++) if (who[k + q * W + j] !== id) cost += 95
            }
            if (score[id] === undefined || cost < score[id]) {
                score[id] = cost
                result[id] = [base[i], base[i + 1], base[i + 2]]
            }
        }
    }
    return result
}
// Project the organ's original sagittal profile, keeping its outline fixed as the organ moves.
const profiles = new Map()
function referenceTrace(s) {
    const exactSide = (view === 6 || view === 2) && Math.abs(yaw - 90) < 0.01 && Math.abs(pitch) < 0.01
    const id = [2, 8, 3][s.kind]
    const available = s.mode === 4 && exactSide && s.alpha[id] > 0
    $('trace').hidden = !available
    if (!available || !s.trace || s.pose[5] < 0.025) return ''
    if (!profiles.has(id)) {
        const outline = []
        for (const mesh of meshes) {
            const { name, base, id: part, group } = mesh.userData
            if (part !== id || name.includes('urethra') || (id !== 3 && !group)) continue
            let top = -Infinity,
                bottom = Infinity
            for (let j = 1; j < base.length; j += 3) {
                top = Math.max(top, base[j])
                bottom = Math.min(bottom, base[j])
            }
            const front = [],
                back = []
            const idx = mesh.geometry.index.array
            for (let k = 0; k < 65; k++) {
                const y = bottom + 0.01 + ((top - bottom - 0.02) * k) / 64
                let lo = Infinity,
                    hi = -Infinity
                for (let i = 0; i < idx.length; i += 3) {
                    for (let e = 0; e < 3; e++) {
                        const a = idx[i + e] * 3,
                            b = idx[i + ((e + 1) % 3)] * 3
                        if (base[a + 1] > y === base[b + 1] > y) continue
                        const t = (y - base[a + 1]) / (base[b + 1] - base[a + 1])
                        const z = base[a + 2] + (base[b + 2] - base[a + 2]) * t
                        lo = Math.min(lo, z)
                        hi = Math.max(hi, z)
                    }
                }
                if (lo <= hi) {
                    front.push([y, hi])
                    back.push([y, lo])
                }
            }
            outline.push([...front, ...back.reverse()])
        }
        profiles.set(id, outline)
    }
    const path = profiles
        .get(id)
        .map(
            (points) =>
                'M' +
                points
                    .map(([y, z]) => {
                        const q = v(0, y, z).project(camera)
                        return (((q.x + 1) * w) / 2).toFixed(1) + ',' + (((1 - q.y) * h) / 2).toFixed(1)
                    })
                    .join('L') +
                'Z',
        )
        .join(' ')
    return (
        '<path d="' +
        path +
        '" fill="none" stroke="white" opacity=".8" stroke-width="3" stroke-dasharray="5 4"/><path d="' +
        path +
        '" fill="none" stroke="#354e60" stroke-width="1.45" stroke-dasharray="5 4"/>'
    )
}
function labels(s) {
    const full = spread >= 400
    const wall = abdomen.some((i) => s.alpha[i] > 0.25)
    const priority = full
        ? wall
            ? [12, 14, 13, 6, 0, 5, 1]
            : [5, 6, 0, 1]
        : s.mode === 4
          ? [
                [2, 9, 8, 3],
                [8, 9, 2, 3],
                [3, 9, 8, 2],
            ][s.kind]
          : s.mode === 3
            ? [3, 4, 1, 9]
            : s.mode === 2
              ? [2, 1, 8, 9]
              : s.female
                ? [8, 1, 2, 10, 9]
                : [0, 1, 2, 3]
    let ids = [...new Set([...priority, ...parts.map((_, i) => i)])].filter((id) => s.alpha[id] > 0)
    if (full && wall && view !== 6) {
        ids = ids.filter((i) =>
            i === 13 ? s.alpha[14] < 0.52 : i === 6 ? Math.max(s.alpha[13], s.alpha[14]) < 0.52 : true,
        )
    }
    if (!s.labels || ids.length === 1) ids = []
    ids = ids.slice(0, w < 450 && s.mode !== 4 ? 3 : 4)
    let sig = ids.join('/') + s.fr
    if (sig !== previous) {
        previous = sig
        $('pins').replaceChildren()
        points.clear()
        for (let id of ids) {
            let b = document.createElement('button')
            b.className = 'pin'
            b.innerHTML = '<i class="dot" style="--dot:' + parts[id][1] + '"></i>' + s.t(parts[id][0])
            b.onclick = () => {
                if (document.body.classList.contains('big')) $('expand').click()
                s.select(id)
            }
            $('pins').appendChild(b)
            points.set(id, b)
        }
    }
    let lines = referenceTrace(s),
        sides = [[], []]
    const anchors = [
        [-93, 61, -10],
        [28, -72, 2],
        [0, -28, 12],
        [0, -6, -48],
        [0, -88, -38],
        [-49, 325, 62],
        [-119, 180, 32],
        [-26, 162, -20],
        [0, -5, 5],
        [0, -76, -10],
        [-53, 9, 10],
        [-43, 18, 10],
        [35, 222, 115],
        [-107, 178, 63],
        [-121, 191, 64],
    ]
    const anchorKey = [
        s.female,
        s.mode,
        yaw,
        pitch,
        view,
        spread,
        w,
        h,
        zoom,
        ...pan.toArray(),
        ...s.alpha,
        ids.join('/'),
    ].join(',')
    if (anchorKey !== placeKey) {
        placeKey = anchorKey
        placements = attach(anchors, ids)
    }
    for (let [id, b] of points) {
        let p = placements[id]
        if (!p) {
            b.hidden = true
            continue
        }

        let q = v(...deform(id, ...p, s.pose)).project(camera),
            x = ((q.x + 1) * w) / 2,
            y = ((1 - q.y) * h) / 2
        b.hidden = x < 1 || x > w - 1 || y < 0 || y > h
        if (b.hidden) continue
        let side = x > w / 2 ? 1 : 0
        if (s.mode === 4 && view === 6 && Math.abs(yaw - 90) < 15 && [8, 9, 2, 3].includes(id))
            side = [3, 9].includes(id) ? 1 : 0
        if (
            sides[side].length >= 2 ||
            (s.mode !== 4 && Math.abs(x - w / 2) < 10 && sides[side].length > sides[1 - side].length)
        )
            side = 1 - side
        sides[side].push({ id, b, x, y })
    }
    sides.forEach((items, side) => {
        items.sort((a, b) => a.y - b.y)
        items.forEach(({ id, b, x, y }, i) => {
            let bw = b.offsetWidth,
                margin = Math.max(8, w * 0.042)
            let left = side ? w - bw - margin : margin,
                edge = side ? left : left + bw
            const small = w < 610
            let pos =
                items.length === 1
                    ? clamp(y, 0.2 * h, 0.77 * h)
                    : h * (small ? [0.15, 0.82] : [0.26, 0.67])[i]
            if (items.length === 1 && small) pos = h * (y > h * 0.5 ? 0.8 : 0.16)
            if (items.length > 2) pos = h * (0.19 + i * 0.27)
            if (!small) pos += (y - h * 0.5) * 0.1
            if (side && pos > h - 168) left -= w < 450 ? 40 : 50
            edge = side ? left : left + bw
            b.style.left = left + 'px'
            b.style.top = pos + 'px'
            const mid = edge + (x - edge) * 0.38
            lines +=
                '<polyline points="' +
                x +
                ',' +
                y +
                ' ' +
                mid +
                ',' +
                pos +
                ' ' +
                edge +
                ',' +
                pos +
                '" fill="none" stroke="#6d8590" stroke-width="1.15"/><circle cx="' +
                x +
                '" cy="' +
                y +
                '" r="4.5" fill="' +
                parts[id][1] +
                '" stroke="white" stroke-width="1.8"/>'
        })
    })
    $('lines').innerHTML = lines
}
export function scale(f) {
    zoom = clamp(zoom * f, 0.48, 5)
    draw()
}
function events() {
    function turn(dx, dy) {
        yaw -= dx * 0.37
        pitch = clamp(pitch + dy * 0.37, -89.99, 89.99)
        if (view !== 6) active().manualView()
        draw()
    }
    function shift(dx, dy) {
        pan.addScaledVector(v().setFromMatrixColumn(camera.matrixWorld, 0), -dx / size).addScaledVector(
            v().setFromMatrixColumn(camera.matrixWorld, 1),
            dy / size,
        )
        draw()
    }
    canvas.onkeydown = (e) => {
        let a = { ArrowRight: [28, 0], ArrowLeft: [-28, 0], ArrowUp: [0, 28], ArrowDown: [0, -28] }[e.key]
        if (a) {
            e.preventDefault()
            turn(...a)
        }
        if (['-', '+', '='].includes(e.key)) scale(e.key === '-' ? 0.82 : 1.22)
    }
    canvas.onwheel = (e) => {
        e.preventDefault()
        scale(Math.exp(-e.deltaY * 0.0013))
    }
    canvas.oncontextmenu = (e) => e.preventDefault()
    let moves = new Map(),
        travel = 0
    canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId)
        moves.set(e.pointerId, [e.clientX, e.clientY])
        travel = moves.size > 1 ? 10 : 0
    }
    canvas.onpointermove = (e) => {
        let p = moves.get(e.pointerId)
        if (!p) return
        let dx = e.clientX - p[0],
            dy = e.clientY - p[1]
        travel += Math.hypot(dx, dy)
        if (moves.size > 1) {
            let b = [...moves.values()].find((x) => x !== p)
            scale(
                Math.hypot(b[0] - e.clientX, b[1] - e.clientY) /
                    Math.max(1, Math.hypot(b[0] - p[0], b[1] - p[1])),
            )
            shift(dx * 0.5, dy * 0.5)
        } else if (e.buttons === 2 || e.shiftKey) shift(dx, dy)
        else turn(dx, dy)
        moves.set(e.pointerId, [e.clientX, e.clientY])
    }
    canvas.onpointercancel = (e) => moves.delete(e.pointerId)
    canvas.onpointerup = (e) => {
        moves.delete(e.pointerId)
        if (travel > 5 || e.button !== 0) return
        let r = canvas.getBoundingClientRect(),
            ray = new T.Raycaster()
        ray.setFromCamera(
            { x: ((e.clientX - r.left) * 2) / w - 1, y: 1 - ((e.clientY - r.top) * 2) / h },
            camera,
        )
        const hit = ray
            .intersectObjects(meshes)
            .find(
                ({ object, point }) =>
                    object.visible &&
                    object.material.opacity > 0.28 &&
                    (!object.material.clippingPlanes.length || point.x <= 0),
            )
        if (hit) active().select(hit.object.userData.id)
    }
}
