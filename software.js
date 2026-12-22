// CPU rasterization for browsers without WebGL 2. The mesh, pose, camera and clipping planes are shared.
import { Matrix4 } from './three.js'
export function fallback(canvas, meshes) {
    const ctx = canvas.getContext('2d')
    let w, h, z, frame, tmp, buf, layer
    const cache = new Map()
    function setSize(width, height) {
        const ratio = Math.min(1.65, Math.sqrt(1200000 / (width * height)))
        w = canvas.width = Math.round(width * ratio)
        h = canvas.height = Math.round(height * ratio)
        frame = ctx.createImageData(w, h)
        buf = frame.data
        z = new Float32Array(w * h)
        tmp = new Float32Array(w * h)
        layer = new Uint8ClampedArray(w * h * 4)
    }
    function raster(m, mat, rot, transparent) {
        let g = m.geometry,
            P = g.attributes.position.array,
            N = g.attributes.normal.array,
            C = g.attributes.color.array,
            I = g.index.array,
            clip = m.material.clippingPlanes.length
        let a = cache.get(m)
        if (!a) {
            a = new Float32Array(P.length * 2)
            cache.set(m, a)
        }
        const e = mat.elements,
            r = rot.elements,
            hex = m.material.color.getHex(),
            red = hex >> 16,
            green = (hex >> 8) & 255,
            blue = hex & 255
        for (let i = 0, j = 0; i < P.length; i += 3, j += 6) {
            let x = P[i],
                y = P[i + 1],
                d = P[i + 2]
            a[j] = (e[0] * x + e[4] * y + e[8] * d + e[12] + 1) * w * 0.5
            a[j + 1] = (1 - e[1] * x - e[5] * y - e[9] * d - e[13]) * h * 0.5
            a[j + 2] = r[2] * x + r[6] * y + r[10] * d
            x = N[i]
            y = N[i + 1]
            d = N[i + 2]
            const nx = r[0] * x + r[4] * y + r[8] * d,
                ny = r[1] * x + r[5] * y + r[9] * d,
                nz = r[2] * x + r[6] * y + r[10] * d
            const k = Math.max(0, -0.46 * nx + 0.62 * ny + 0.63 * nz)
            const rim = Math.max(0, 0.85 * nx + 0.28 * ny - 0.26 * nz)
            const spec = 28 * Math.pow(Math.max(0, -0.26 * nx + 0.35 * ny + 0.899 * nz), 23)
            const val = (0.64 + 0.416 * k + 0.115 * rim + 0.065 * ny) * Math.sqrt(C[i])
            a[j + 3] = red * val + spec + 9 * rim
            a[j + 4] = green * val + spec + 13 * rim
            a[j + 5] = blue * val + spec + 22 * rim
        }
        let target = transparent ? tmp : z,
            opacity = m.material.opacity
        if (transparent) tmp.fill(-1e5)
        for (let i = 0; i < I.length; i += 3) {
            const A = I[i] * 6,
                B = I[i + 1] * 6,
                D = I[i + 2] * 6
            if (clip && P[A / 2] + P[B / 2] + P[D / 2] > 0) continue
            let x0 = a[A],
                y0 = a[A + 1],
                x1 = a[B],
                y1 = a[B + 1],
                x2 = a[D],
                y2 = a[D + 1]
            let det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
            if (Math.abs(det) < 0.0001) continue
            let xmin = Math.max(0, Math.ceil(Math.min(x0, x1, x2))),
                xmax = Math.min(w - 1, Math.floor(Math.max(x0, x1, x2))),
                ymin = Math.max(0, Math.ceil(Math.min(y0, y1, y2))),
                ymax = Math.min(h - 1, Math.floor(Math.max(y0, y1, y2)))
            let du = (y1 - y2) / det,
                dv = (y2 - y0) / det,
                eu = (x2 - x1) / det,
                ev = (x0 - x2) / det
            for (let y = ymin; y <= ymax; y++) {
                let u = du * (xmin - x2) + eu * (y - y2),
                    v = dv * (xmin - x2) + ev * (y - y2)
                for (let x = xmin, ix = y * w + xmin; x <= xmax; x++, ix++, u += du, v += dv) {
                    let t = 1 - u - v
                    if (u < -0.00001 || v < -0.00001 || t < -0.00001) continue
                    let depth = u * a[A + 2] + v * a[B + 2] + t * a[D + 2]
                    if (depth <= target[ix] || depth <= z[ix]) continue
                    target[ix] = depth
                    const pix = ix * 4
                    const dst = transparent ? layer : buf
                    for (let c = 0; c < 3; c++)
                        dst[pix + c] = u * a[A + 3 + c] + v * a[B + 3 + c] + t * a[D + 3 + c]
                    dst[pix + 3] = 255
                }
            }
        }
        if (transparent) {
            for (let i = 0; i < tmp.length; i++)
                if (tmp[i] > -1e5) {
                    let pix = i * 4,
                        prev = (buf[pix + 3] / 255) * (1 - opacity),
                        out = opacity + prev
                    for (let c = 0; c < 3; c++)
                        buf[pix + c] = (buf[pix + c] * prev + opacity * layer[pix + c]) / out
                    buf[pix + 3] = out * 255
                }
        }
    }
    function shade() {
        const offsets = [
            -4,
            4,
            -4 * w,
            4 * w,
            -10 * w - 9,
            10 * w - 9,
            -10 * w + 9,
            10 * w + 9,
            17,
            -17,
            17 * w,
            -17 * w,
        ]
        for (let i = w * 17; i < z.length - w * 17; i++) {
            if (z[i] === -1e5) continue
            let occ = 0,
                d = z[i]
            for (let j = 0; j < 12; j++) {
                let dz = z[i + offsets[j]] - d
                if (dz > (j < 4 ? 1.3 : 4) && dz < 48) occ += 1 - dz / 48
            }
            let q = 1 - 0.037 * occ
            buf[i * 4] *= q
            buf[i * 4 + 1] *= q
            buf[i * 4 + 2] *= q
        }
    }
    function render(scene, camera) {
        let mat = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        z.fill(-1e5)
        buf.fill(0)
        for (let m of meshes)
            if (m.visible && !m.material.transparent) raster(m, mat, camera.matrixWorldInverse, false)
        shade()
        for (let m of meshes)
            if (m.visible && m.material.transparent) raster(m, mat, camera.matrixWorldInverse, true)
        ctx.putImageData(frame, 0, 0)
    }
    return { setSize, render }
}
