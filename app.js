import icons from './icons.js'
import { scenarios, parts, views, manual, examples, abdomen } from './content.js'
import { init, frame, scale, draw, refresh } from './scene.js'

// To trace Breathing, follow two clicks and then one animation frame.
// Breathing → reset(1) → defaults() → sample() → render()
// Play → run(true) enables the loop that starts after init() finishes.
// Each playing frame → tick() → sample() → adjust() → draw() → deform() in scene.js

const $ = (id) => document.getElementById(id)
const icon = (key, n = 18) =>
    '<svg aria-hidden="true" width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
    icons[key] +
    '</svg>'
icons.prolapse =
    '<path d="M5 7C2 7 1 3 4 3c3 0 4 3 8 3s5-3 8-3c3 0 2 4-1 4M6 5c-1 6 5 7 5 12v3h2v-3c0-5 6-6 5-12M8 8q4 2 8 0"/>'
let female = true,
    kind = 0,
    trace = true
const wallLink = () => location.hash === '#abdomen'
const linkedMode = () => (location.hash === '#prolapse' ? 4 : wallLink() ? 1 : 0)
let wallOpen = wallLink(),
    wallOnly = false
const wallShown = () => abdomen.some((i) => alpha[i] > 0)
const wholeWall = () => abdomen.every((i) => alpha[i] > 0)
function setWall(value) {
    for (const i of abdomen) alpha[i] = value
}
const mainView = () => [0, 0, 6, 6, 6][mode]

// Global state variables
let savedCam = 0,
    fr = false,
    // mode is the active scenario's index in the scenarios array in content.js.
    // 0 = Lift & release, 1 = Breathing, 2 = Coughing, 3 = Bowel movement, 4 = Prolapse.
    mode = linkedMode(),
    alpha = [],
    selected = -1,
    saved = null,
    pose = [],
    view = 0, // view is the current camera view index in the views array in content.js.
    cam = 0,
    labels = true,
    playing = false,
    loop = true,
    speed = 1,
    elapsed = 0,
    values = [],
    phase = 0,
    guided = true,
    compare = false,
    ready = false
const t = (s) => s.split('|')[+fr] || s.split('|')[0],
    // This arrow function reads the current mode on each call. For Breathing, sc().seconds is 8.
    sc = () => scenarios[mode]

/** Clamp x to [0, 1] and ease the movement so it starts and ends gradually. */
const smooth = (x) => (x = Math.min(1, Math.max(0, x))) * x * (3 - 2 * x)

/** Rise from 0 to 1 between a and b, hold until c, then fall to 0 by d. Times are fractions of a cycle. */
const pulse = (x, a, b, c, d) => smooth((x - a) / (b - a)) * (1 - smooth((x - c) / (d - c)))

/**
 * Restore the scenario's layer opacities and camera, keeping the playback position.
 * The final [mode] picks one row. Each column matches a part ID in content.js.
 * For Breathing, alpha[5] shows the diaphragm and alpha[6] sets the transversus to 18% opacity.
 */
function defaults() {
    alpha = [
        [1, 1, 1, 1, 0, 0, 0, 0],
        [1, 1, 1, 1, 0, 1, 0.18, 1],
        [0.23, 1, 1, 1, 0, 0, 0, 0],
        [0.15, 1, 0, 1, 1, 0, 0, 0],
        [0, 1, 1, 1, 0, 0, 0, 0],
    ][mode]
    // Spread (...) appends the four opacities individually, like Python's list.extend().
    alpha.push(...(female ? (mode === 0 ? [1, 1, 1, 1] : [1, 1, 0, 0]) : [0, 0, 0, 0]))
    alpha.push(0, 0, 0)
    wallOpen = wallLink()
    wallOnly = false
    if (wallLink()) setWall(1)
    saved = null
    selected = -1
    cam = view = mainView()
}

/**
 * Convert elapsed seconds into slider values and a phase index for the active scenario.
 * Follow mode === 1 at 4 seconds. x is 4 / 8, so the cosine gives values = [1]
 * at peak inhalation. Both tick() and the timeline slider use this calculation.
 */
function sample() {
    const x = elapsed / sc().seconds
    // mode 0 is Lift & release, 1 is Breathing, 2 is Coughing, 3 is Bowel movement, 4 is Prolapse.

    // values = normalized movement parameters (0–1)
    // phase = the section of the timeline animation, purely front-end

    if (!mode) {
        values = [pulse(x, 0.06, 0.36, 0.55, 0.91)]
        phase = x < 0.06 || x > 0.91 ? 0 : x < 0.36 ? 1 : x < 0.55 ? 2 : 3
    }
    if (mode === 1) {
        values = [0.5 - 0.5 * Math.cos(x * 2 * Math.PI)]
        phase = x < 0.5 ? 0 : 1
    }
    if (mode === 2) {
        values = [pulse(x, 0.34, 0.42, 0.45, 0.56), compare ? 0 : 0.88 * pulse(x, 0.12, 0.32, 0.54, 0.78)]
        phase = x < 0.12 || x > 0.78 ? 0 : x < 0.34 ? 1 : x < 0.56 ? 2 : 3
    }
    if (mode === 3) {
        values = [
            0.68 * pulse(x, 0.28, 0.47, 0.64, 0.82),
            compare ? 0.08 : 0.94 * pulse(x, 0.08, 0.37, 0.72, 0.95),
        ]
        phase = x < 0.08 || x > 0.95 ? 0 : x < 0.37 ? 1 : x < 0.72 ? (compare ? 4 : 2) : 3
    }
    if (mode === 4) {
        values = [pulse(x, 0.07, 0.42, 0.62, 0.95)]
        phase = x <= 0.07 || x >= 0.95 ? 0 : x < 0.42 ? 1 : x <= 0.62 ? 2 : 3
    }
}

/**
 * Map the sliders to the pose that scene.js reads, update the controls and call draw().
 * The first four pose entries are lift, breath, pressure and release. Prolapse adds kind and amount.
 * For Breathing, array destructuring sets a to values[0] and leaves b undefined.
 * At 4 seconds the selected row gives pose = [0, 1, 0, 0].
 */
function adjust() {
    const [a, b] = values

    // pose = [lift, breath, pressure, release]
    // These 4 parameters are used by deform() in scene.js
    // to calculate the displacement of each vertex.
    // Prolapse adds two extra parameters: [kind, amount].
    pose = [
        [a, 0, 0, 0],               // Lift & release
        [0, a, 0, 0],               // Breathing
        [b, 0, a, 0],               // Coughing
        [0.15 * (1 - b), 0, a, b],  // Bowel movement
        [0, 0, 0, 0, kind, a],      // Prolapse
    ][mode]
    if (mode === 4) {
        $('base').setAttribute('aria-pressed', a === 0)
        $('peak').setAttribute('aria-pressed', a === 1)
    }
    for (let i = 0; i < values.length; i++) {
        const v = Math.round(values[i] * 100)
        $('range' + i).value = v
        $('out' + i).textContent = v + '%'
        paint($('range' + i))
    }
    $('phase').textContent = guided ? t(sc().phases[phase]) : t('Manual|Manuel')
    $('time').value = (elapsed / sc().seconds) * 1000
    paint($('time'))
    $('clock').textContent = elapsed.toFixed(1) + ' / ' + sc().seconds + ' s'

    // For pelvic floor vertices, deform() computes shift = 15*lift - 8*breath - 8*pressure - 5*release.
    // Each vertex moves from its resting height by Δy = shift * f, where f ranges from 0 to 1
    // based on its position. At peak inhalation, shift = -8, so a vertex with f = 0.5 drops 4 units.
    draw()
}
function paint(el) {
    el.style.setProperty('--progress', (el.value / el.max) * 100 + '%')
}

/**
 * Configure a button by element or ID. Assigning action to onclick saves a function
 * for the browser to call later. For example, () => reset(i) remembers this button's i.
 */
function button(el, html, title, action, on) {
    if (typeof el === 'string') el = $(el)
    el.innerHTML = html
    el.title = el.ariaLabel = t(title)
    el.onclick = action
    if (on !== undefined) el.setAttribute('aria-pressed', on)
}

/**
 * Set the playing flag that tick() checks and switch the Play/Pause icon.
 * The click handler evaluates !playing at click time. Play resumes a paused or
 * scrubbed cycle, but starts at zero after a manual adjustment or a finished cycle.
 */
function run(on) {
    playing = on
    if (on && (!guided || elapsed >= sc().seconds)) {
        guided = true
        elapsed = 0
        sample()
        adjust()
    }
    button('play', icon(on ? 'pause' : 'play', 21), on ? 'Pause' : 'Play cycle|Lecture', () => run(!playing))
}
function repeat() {
    button(
        'loop',
        icon(loop ? 'repeat' : 'repeat-off', 20),
        loop ? 'Disable loop|Désactiver la boucle' : 'Enable loop|Activer la boucle',
        () => {
            loop = !loop
            repeat()
        },
    )
    $('loop').classList.toggle('on', loop)
}
function viewLabel() {
    button(
        'view',
        icon('box') + t(views[view]) + icon('chevron-down', 15),
        'Camera view|Angle de vue',
        () => {
            $('views').hidden = !$('views').hidden
            $('view').setAttribute('aria-expanded', !$('views').hidden)
        },
    )
}
function camera(i) {
    view = cam = i
    frame(i)
    viewLabel()
    $('views').hidden = true
    $('view').setAttribute('aria-expanded', false)
}
function traceBtn() {
    const name = 'Reference outline|Contour initial'
    button(
        'trace',
        '<i></i>' + t(name),
        name,
        () => {
            trace = !trace
            traceBtn()
            draw()
        },
        trace,
    )
}
function labelsBtn() {
    button(
        'labels',
        icon('tag', 16) + t('Labels|Étiquettes') + '<i></i>',
        'Toggle labels|Étiquettes',
        () => {
            labels = !labels
            labelsBtn()
            draw()
        },
        labels,
    )
}
function expand() {
    let big = document.body.classList.contains('big')
    button(
        'expand',
        icon(big ? 'minimize' : 'maximize'),
        big ? 'Exit large view|Réduire' : 'Expand model|Agrandir',
        () => {
            document.body.classList.toggle('big')
            expand()
        },
    )
}
function select(i) {
    if (abdomen.includes(i)) wallOpen = true
    selected = selected === i ? -1 : i
    rows()
    if (selected >= 0 && !document.body.classList.contains('big')) {
        const box = $('details')
        let rect = box.getBoundingClientRect()
        if (rect.bottom > innerHeight || rect.top < 0)
            box.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
}
function updateWall(value, all = false) {
    const before = wallShown(),
        wasSolo = !!saved && !wallOnly
    if (wasSolo) {
        alpha = saved
        saved = null
    }
    if (!value && !alpha.some((v, k) => v && !abdomen.includes(k))) {
        if (saved) {
            alpha = saved
            saved = null
            wallOnly = false
        } else return false
    }
    setWall(value)
    if (all) {
        wallOpen = true
        selected = -1
    }
    rows()
    if (value && (!before || wasSolo || all)) camera(0)
    else if (!value) camera(mainView())
    else refresh()
    return true
}
function wallRow() {
    const row = document.createElement('div'),
        toggle = document.createElement('button'),
        eye = document.createElement('button')
    const label = 'Abdominal muscles|Muscles abdominaux'
    const on = wallShown()
    row.className = 'row wallTitle' + (on ? '' : ' off') + (wallOpen ? ' current' : '')
    button(
        toggle,
        '<i class="dot"></i>' + t(label) + icon(wallOpen ? 'chevron-down' : 'chevron-right', 15),
        label,
        () => {
            wallOpen = !wallOpen
            if (!wallOpen && abdomen.includes(selected)) selected = -1
            rows()
        },
    )
    toggle.setAttribute('aria-expanded', wallOpen)
    const action = on
        ? 'Hide abdominal muscles|Masquer les muscles abdominaux'
        : 'Show abdominal muscles|Afficher les muscles abdominaux'
    button(eye, icon(on ? 'eye' : 'eye-off'), action, () => {
        if (!updateWall(on ? 0 : 1, !on)) {
            defaults()
            rows()
            camera(cam)
        }
    })
    if (on && !wholeWall()) eye.className = 'partial'
    row.append(toggle, eye)
    $('rows').append(row)
    if (!wallOpen) return
    const panel = document.createElement('div')
    panel.className = 'wallTools'
    panel.innerHTML =
        '<div class="spread"><label for="wallAlpha">' +
        t('Group opacity|Opacité globale') +
        '</label><button id="wallSolo"></button></div><input id="wallAlpha" type="range" min="0" max="100">'
    $('rows').append(panel)
    const slider = $('wallAlpha')
    const level = () => Math.round(Math.max(...abdomen.map((i) => alpha[i])) * 100)
    slider.value = level()
    paint(slider)
    slider.oninput = () => {
        const before = wallShown()
        const wasSolo = !!saved && !wallOnly
        if (wasSolo) {
            alpha = saved
            saved = null
        }
        if (!+slider.value && !alpha.some((v, k) => v && !abdomen.includes(k))) slider.value = 1
        const visible = abdomen.filter((i) => alpha[i] > 0)
        if (!visible.length) setWall(+slider.value / 100)
        else for (const i of visible) alpha[i] = +slider.value / 100
        paint(slider)
        if (wasSolo || before !== wallShown()) camera(wallShown() ? 0 : mainView())
        else refresh()
        if (abdomen.includes(selected) && visible.includes(selected)) {
            $('opacity').value = slider.value
            paint($('opacity'))
            $('percent').textContent = slider.value + '%'
        }
    }
    slider.onchange = () => {
        const focus = document.activeElement === slider
        rows()
        if (focus) $('wallAlpha').focus({ preventScroll: true })
    }
    const text = wallOnly ? 'Restore|Rétablir' : 'Isolate group|Isoler le groupe'
    button('wallSolo', icon('focus', 15) + t(text), text, () => {
        if (wallOnly) {
            alpha = saved
            saved = null
            wallOnly = false
            rows()
            camera(savedCam)
        } else {
            if (!saved) savedCam = cam
            saved = saved || alpha.slice()
            alpha = parts.map(() => 0)
            setWall(1)
            wallOnly = true
            rows()
            camera(0)
        }
    })
}
function rows() {
    $('rows').replaceChildren()
    const order = [
        0,
        1,
        -1,
        ...(wallOpen ? abdomen : []),
        ...(female ? [8, 9, 2, 3, 10, 11] : [2, 3]),
        4,
        5,
        7,
    ]
    order.forEach((i) => {
        if (i === -1) {
            wallRow()
            return
        }
        const [name, color, , desc] = parts[i]
        const row = document.createElement('div')
        row.className =
            'row' +
            (abdomen.includes(i) ? ' wallChild' : '') +
            (alpha[i] ? '' : ' off') +
            (selected === i ? ' current' : '')
        const b = document.createElement('button'),
            eye = document.createElement('button')
        button(
            b,
            '<i class="dot" style="--dot:' +
                color +
                '"></i>' +
                t(name) +
                icon(selected === i ? 'chevron-down' : 'chevron-right', 15),
            name,
            () => select(i),
        )
        b.setAttribute('aria-expanded', selected === i)
        button(
            eye,
            icon(alpha[i] ? 'eye' : 'eye-off'),
            t(alpha[i] ? 'Hide |Masquer ' : 'Show |Afficher ') + t(name),
            () => {
                if (saved && !wallOnly) {
                    let showing = !!alpha[i]
                    alpha = saved
                    saved = null
                    if (!showing) alpha[i] = 1
                    rows()
                    camera(savedCam)
                    return
                }
                if (wallOnly && !abdomen.includes(i)) {
                    wallOnly = false
                    saved = null
                }
                const prev = wallShown()
                alpha[i] = alpha[i] ? 0 : 1
                if (!alpha.some(Boolean)) {
                    alpha[i] = 1
                    select(i)
                    return
                }
                rows()
                if (prev !== wallShown()) camera(wallShown() ? 0 : mainView())
                else frame(cam, true)
            },
        )
        row.append(b, eye)
        $('rows').appendChild(row)
        if (selected === i) {
            let details = document.createElement('div')
            details.id = 'details'
            details.className = 'explain'
            details.innerHTML =
                t(desc) +
                '<div class="spread"><label for="opacity">' +
                t('Opacity|Opacité') +
                ' <span id="percent"></span></label><button id="solo"></button></div><input id="opacity" type="range" min="0" max="100">'
            $('rows').append(details)
            const slider = $('opacity')
            slider.value = Math.round(alpha[i] * 100)
            function percent() {
                paint(slider)
                $('percent').textContent = slider.value + '%'
            }
            percent()
            slider.onchange = () => {
                let focused = document.activeElement === slider
                rows()
                if (focused) $('opacity').focus({ preventScroll: true })
            }
            slider.oninput = () => {
                let hidden = alpha[i] === 0
                if (saved && hidden && !(wallOnly && abdomen.includes(i))) {
                    saved = null
                    wallOnly = false
                }
                if (!+slider.value && !alpha.some((v, k) => k !== i && v)) slider.value = 1
                alpha[i] = slider.value / 100
                percent()
                if (hidden !== (alpha[i] === 0)) {
                    if (abdomen.includes(i) && alpha[i] && alpha.filter(Boolean).length > 1) camera(0)
                    else frame(cam, true)
                    eye.innerHTML = icon(alpha[i] ? 'eye' : 'eye-off')
                    row.classList.toggle('off', !alpha[i])
                } else refresh()
            }
            const solo = saved && !wallOnly && alpha[i] > 0
            button(
                'solo',
                icon('focus', 16) + t(solo ? 'Restore|Rétablir' : 'Isolate|Isoler'),
                solo ? 'Restore|Rétablir' : 'Isolate|Isoler',
                () => {
                    wallOnly = false
                    if (solo) {
                        alpha = saved
                        saved = null
                        rows()
                        camera(savedCam)
                    } else {
                        if (!saved) savedCam = cam
                        saved = saved || alpha.slice()
                        alpha = parts.map((_, k) => +(i === k))
                        rows()
                        camera(abdomen.includes(i) ? 0 : cam === 6 ? 2 : cam)
                    }
                },
            )
        }
    })
}

/**
 * Build the scenario's movement sliders and comparison buttons.
 * Dragging a movement slider pauses playback and writes directly to values[i].
 * The leading + converts the input's text to a number before division by 100.
 */
function controls() {
    $('adjust').innerHTML = sc()
        .controls.map(
            ([title, a, b], i) =>
                '<div class="control"><div class="spread"><label for="range' +
                i +
                '">' +
                t(title) +
                '</label><output id="out' +
                i +
                '"></output></div><input id="range' +
                i +
                '" type="range" min="0" max="100"><div class="spread extremes"><span>' +
                t(a) +
                '</span><span>' +
                t(b) +
                '</span></div></div>',
        )
        .join('')
    sc().controls.forEach(
        (c, i) =>
            ($('range' + i).oninput = (e) => {
                run(false)
                guided = false
                values[i] = +e.target.value / 100
                adjust()
            }),
    )
    if (mode === 4) {
        const types = document.createElement('div')
        types.id = 'proTypes'
        types.className = 'compare'
        examples.forEach(([name], k) => {
            let b = document.createElement('button')
            b.style.setProperty('--dot', parts[[2, 8, 3][k]][1])
            button(
                b,
                t(name),
                name,
                () => {
                    kind = k
                    run(false)
                    elapsed = 4
                    guided = true
                    sample()
                    defaults()
                    render()
                    camera(6)
                },
                k === kind,
            )
            types.append(b)
        })
        $('adjust').prepend(types)
        const compareButtons = document.createElement('div')
        compareButtons.id = 'proButtons'
        for (let i = 0; i < 2; i++) {
            const b = document.createElement('button')
            b.id = i ? 'peak' : 'base'
            const name = i ? 'Show prolapse|Voir le prolapsus' : 'Reference|Référence'
            button(b, t(name), name, () => {
                elapsed = i ? 4 : 0
                run(false)
                guided = true
                sample()
                adjust()
            })
            compareButtons.append(b)
        }
        const note = document.createElement('p')
        note.id = 'exampleNote'
        note.textContent = t(
            'Percentages indicate movement in the model, not a clinical stage.|Le pourcentage indique le mouvement illustré, sans correspondance avec un stade clinique.',
        )
        $('adjust').append(compareButtons, note)
    } else if (mode >= 2) {
        let bar = document.createElement('div')
        bar.className = 'compare'
        const names =
            mode === 2
                ? ['Early lift|Anticipée', 'No lift|Sans contraction']
                : ['Coordinated|Coordonnée', 'Tight outlet|Sortie serrée']
        names.forEach((a, k) => {
            const b = document.createElement('button')
            button(
                b,
                t(a),
                a,
                () => {
                    compare = !!k
                    guided = true
                    controls()
                    elapsed = mode === 2 ? 2.15 : 4.8
                    run(false)
                    sample()
                    adjust()
                },
                compare === !!k,
            )
            bar.append(b)
        })
        $('adjust').prepend(bar)
    }
}

/**
 * Handle a scenario selection. Breathing calls reset(1), so mode becomes 1
 * before defaults() picks the layers and sample() calculates the pose inputs at time zero.
 */
function reset(i) {
    if (i === 4) {
        female = true
        kind = 0
    }
    if (i === 4 || location.hash === '#prolapse' || (wallLink() && i !== 1))
        history.replaceState(null, '', location.pathname + location.search + (i === 4 ? '#prolapse' : ''))
    mode = i
    trace = true
    elapsed = 0
    playing = false
    guided = true
    compare = false
    speed = 1
    loop = true
    labels = true
    defaults()
    sample()
    render()
    camera(cam)
    $('stage').scrollIntoView({ block: 'nearest' })
    document.querySelector('aside').scrollTop = 0
}

/**
 * Rebuild the interface and connect its event handlers. Find scenarios.forEach()
 * for the scenario buttons and run(playing) for Play. Subsequent animation frames
 * update the existing controls through adjust() instead of rebuilding them here.
 */
function render() {
    document.documentElement.lang = fr ? 'fr' : 'en'
    $('modelName').textContent = t('Anatomy model|Modèle')
    $('sex').replaceChildren()
    for (let f of [true, false]) {
        let b = document.createElement('button'),
            name = f ? 'Female|Féminin' : 'Basic|De base'
        button(
            b,
            t(name),
            name,
            () => {
                if (f === female) return
                female = f
                reset(mode === 4 ? 0 : mode)
            },
            female === f,
        )
        $('sex').append(b)
    }
    $('modes').replaceChildren()
    scenarios.forEach((s, i) => {
        let b = document.createElement('button')
        button(b, icon(s.icon) + t(s.name), s.name, () => reset(i), i === mode)
        $('modes').append(b)
    })
    button('lang', icon('languages', 17) + (fr ? 'EN' : 'FR'), fr ? 'English' : 'Français', () => {
        fr = !fr
        render()
    })
    button('guide', icon('book-open') + t('Guide|Guide'), 'Guide', guide)
    button('reset', icon('rotate-ccw', 17), 'Reset simulation|Réinitialiser', () => reset(mode))
    $('title').textContent = t(sc().title || sc().name)
    $('caption').textContent = t(sc().desc)
    controls()
    $('watch').innerHTML =
        '<strong>' +
        icon('scan-eye', 18) +
        t(mode === 4 ? examples[kind][1] : 'What to watch|À observer') +
        '</strong>' +
        t(mode === 4 ? examples[kind][2] : sc().tip)
    if (wallLink())
        $('watch').innerHTML =
            '<strong>' +
            icon('layers', 18) +
            t('Explore the layers|Explorer les couches') +
            '</strong>' +
            t(
                'Hide the external oblique, then the internal oblique, to reveal the deep transverse layer. Press Play to see the wall move with a breath.|Masquez l’oblique externe, puis l’oblique interne pour voir le transverse. Lancez la lecture pour observer la paroi pendant la respiration.',
            )
    $('layers').innerHTML = icon('layers', 19) + t('Anatomy layers|Couches anatomiques')
    button('all', t('Restore|Rétablir'), 'Restore layers|Rétablir les couches', () => {
        defaults()
        rows()
        camera(cam)
    })
    rows()
    viewLabel()
    labelsBtn()
    traceBtn()
    expand()
    $('views').replaceChildren()
    views.slice(0, -1).forEach((name, i) => {
        let b = document.createElement('button')
        button(b, t(name), name, () => camera(i))
        $('views').append(b)
    })
    $('zoom').replaceChildren()
    for (let [ic, title, fn] of [
        ['plus', 'Zoom in|Zoom avant', () => scale(1.18)],
        ['minus', 'Zoom out|Zoom arrière', () => scale(1 / 1.18)],
        ['scan', 'Reset camera|Recentrer', () => camera(mainView())],
    ]) {
        let b = document.createElement('button')
        button(b, icon(ic, 19), title, fn)
        $('zoom').append(b)
    }
    $('help').innerHTML =
        icon('rotate-3d', 16) +
        t('Drag to rotate|Glisser pour pivoter') +
        '<b>·</b>' +
        icon('mouse', 15) +
        t('Scroll to zoom|Molette pour zoomer')
    $('axis').title = t(
        'Anterior, posterior, left, right, superior, inferior|Antérieur, postérieur, gauche, droite, supérieur, inférieur',
    )
    $('time').ariaLabel = t('Animation timeline|Chronologie')
    // Scrubbing pauses the cycle and maps the timeline's 0–1000 range to seconds.
    // Keeping guided true lets Play resume from the selected time.
    $('time').oninput = (e) => {
        run(false)
        guided = true
        elapsed = (sc().seconds * e.target.value) / 1000
        sample()
        adjust()
    }
    button('speed', speed + '×', 'Playback speed|Vitesse', () => {
        speed = { 1: 1.5, 1.5: 2, 2: 0.5, '.5': 1 }[speed] || 1
        $('speed').textContent = speed + '×'
    })
    run(playing)
    repeat()
    $('foot').innerHTML =
        icon('info', 15) +
        t('Illustrative model|Modèle illustratif') +
        ' · <button id="sources">' +
        t('Sources & credits|Sources et crédits') +
        '</button>'
    $('sources').onclick = () => guide(true)
    button('close', icon('x', 21), 'Close|Fermer', () => $('dialog').close())
    adjust()
}
function guide(credits = false) {
    run(false)
    const links = (url, label) =>
        '<a target="_blank" rel="noopener noreferrer" href="' + url + '">' + label + '</a>'
    $('manual').innerHTML =
        manual
            .map(
                ([title, para], i) =>
                    '<h' + (i ? 2 : 1) + '>' + t(title) + '</h' + (i ? 2 : 1) + '><p>' + t(para) + '</p>',
            )
            .join('') +
        '<h2 id="references">' +
        t('Clinical references|Sources cliniques') +
        '</h2><p>' +
        links('https://www.ncbi.nlm.nih.gov/books/NBK551649/', 'StatPearls · Abdominal wall anatomy') +
        '<br>' +
        links(
            'https://www.rcog.org.uk/for-the-public/browse-our-patient-information/pelvic-organ-prolapse/',
            'RCOG · Pelvic organ prolapse',
        ) +
        '<br>' +
        links('https://www.ncbi.nlm.nih.gov/books/NBK279429/', 'IQWiG · Pelvic floor training') +
        '<br>' +
        links('https://www.wchc.nhs.uk/services/pelvic-health/pelvic-floor-exercises/', 'NHS · The Knack') +
        '<br>' +
        links('https://pmc.ncbi.nlm.nih.gov/articles/PMC4409469/', 'ANMS–ESNM · Bowel coordination') +
        '</p><h2>' +
        t('Model credits|Crédits du modèle') +
        '</h2><p>' +
        links('https://marrow.akhan.me/credits/', 'Marrow') +
        ' · ' +
        links('https://www.z-anatomy.com/', 'Z-Anatomy') +
        ' (Gauthier Kervyn et al., CC BY-SA 4.0) · BodyParts3D © The Database Center for Life Science, Japan (' +
        links('https://creativecommons.org/licenses/by-sa/2.1/jp/', 'CC BY-SA 2.1 JP') +
        ').</p><p>' +
        links(
            'https://doi.org/10.48539/HBM352.BTSQ.586',
            'HuBMAP Human Reference Atlas · 3D Reference Organ Set for Female (United, v1.5)',
        ) +
        ' · Kristen Browne &amp; Heidi Schlehlein, 2023 (' +
        links('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') +
        ').</p><p>' +
        t(
            'Selected meshes, modified geometry, shading and animation shared under |Sélection des maillages, géométrie modifiée, ombrage et animation sous licence ',
        ) +
        links('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0') +
        '. ' +
        links('./anatomy.bin', 'Mesh data') +
        ' · ' +
        links('./parts.json', 'Index') +
        ' · ' +
        links('./female.bin', 'Female meshes') +
        ' · ' +
        links('./female.json', 'Female index') +
        ' · ' +
        links('./abdomen.bin', 'Abdominal meshes') +
        ' · ' +
        links('./abdomen.json', 'Abdominal index') +
        ' · ' +
        links('./scene.js', 'Motion') +
        '</p><p>' +
        links('./licenses.txt', 'Three.js · Inter · Lucide') +
        '</p>'
    $('dialog').showModal()
    $('dialog').scrollTop = credits === true ? $('references').offsetTop - 18 : 0
}
$('dialog').onclick = (e) => {
    if (e.target === $('dialog')) {
        const b = e.target.getBoundingClientRect()
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
            e.target.close()
    }
}
document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#view,#views')) {
        $('views').hidden = true
        $('view').setAttribute('aria-expanded', false)
    }
})
document.addEventListener('keydown', (e) => {
    if ($('dialog').open) return
    if (e.key === 'Escape') {
        if (!$('views').hidden) $('views').hidden = true
        else if (document.body.classList.contains('big')) $('expand').click()
    }
    if (e.code === 'Space' && !e.target.closest('button,input')) {
        e.preventDefault()
        run(!playing)
    }
})
let before = 0
document.addEventListener('visibilitychange', () => (before = performance.now()))

/**
 * The browser passes a timestamp in milliseconds to this animation callback.
 * While playing in a visible tab, advance elapsed by the time since the previous
 * frame (capped at 0.32 seconds before applying speed), then sample and draw.
 * Schedule the next callback even while paused so run(true) can resume the cycle.
 */
function tick(ms) {
    if (playing && !document.hidden) {
        elapsed += Math.min((ms - before) * 0.001, 0.32) * speed
        if (elapsed >= sc().seconds) {
            if (loop) elapsed %= sc().seconds
            else {
                elapsed = sc().seconds
                run(false)
            }
        }
        sample()
        adjust()
    }
    before = ms
    requestAnimationFrame(tick)
}
window.addEventListener('hashchange', () => reset(linkedMode()))

// Startup runs once. The arrow function passed to init() returns a fresh object
// whenever scene.js calls active(), so draw() sees the latest pose and alpha.
defaults()
sample()
render()
init(() => ({
    mode,
    trace,
    female,
    kind,
    alpha,
    pose,
    fr,
    t,
    labels,
    select,
    manualView: () => {
        if (view !== 7) {
            view = 7
            viewLabel()
        }
    },
}))
    // Once the meshes have loaded, frame the model and schedule the first tick.
    .then(() => {
        ready = true
        frame(cam)
        requestAnimationFrame(tick)
    })
    .catch((e) => {
        console.error(e)
        $('load').textContent = '3D model unavailable. Reload to retry. ' + e.message
    })
