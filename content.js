export const scenarios = [
    {
        name: 'Lift & release|Contraction',
        title: 'Lift & release|Contraction et relâchement',
        icon: 'move-vertical',
        seconds: 8,
        desc: 'Explore how the pelvic floor lifts inward during a contraction and returns to rest as it relaxes.|Observez le plancher pelvien se soulever vers l’intérieur lors d’une contraction et revenir au repos lors du relâchement.',
        controls: [['Muscle activation|Activation musculaire', 'Relaxed|Au repos', 'Contracted|Contracté']],
        tip: 'Watch the pink muscles draw up and in. Switch to the underside view to see the opening narrow, then widen again.|Les muscles roses remontent et se rapprochent. En vue inférieure, observez l’ouverture se rétrécir puis s’élargir.',
        phases: ['At rest|Au repos', 'Lifting|Contraction', 'Holding|Maintien', 'Releasing|Relâchement'],
    },
    {
        name: 'Breathing|Respiration',
        icon: 'wind',
        seconds: 8,
        desc: 'Follow the diaphragm and pelvic floor through one slow, relaxed breath.|Suivez le diaphragme et le plancher pelvien au cours d’une respiration lente et détendue.',
        controls: [['Breath depth|Amplitude respiratoire', 'Exhaled|Expiré', 'Inhaled|Inspiré']],
        tip: 'On an inhale, the diaphragm lowers and the pelvic floor usually lengthens and descends. Both rise again on a relaxed exhale.|À l’inspiration, le diaphragme descend. Le plancher pelvien s’allonge et descend généralement aussi. Tous deux remontent à l’expiration.',
        phases: ['Inhaling|Inspiration', 'Exhaling|Expiration'],
    },
    {
        name: 'Coughing|Toux',
        icon: 'activity',
        seconds: 5,
        desc: 'Compare the same brief pressure increase with and without a pelvic floor lift just before a cough.|Comparez la même hausse de pression avec et sans contraction du plancher pelvien juste avant de tousser.',
        controls: [
            ['Abdominal pressure|Pression abdominale', 'Resting|Au repos', 'Peak|Pic'],
            ['Muscle activation|Activation musculaire', 'Relaxed|Au repos', 'Contracted|Contracté'],
        ],
        tip: 'The early lift is called the Knack. Compare the position of the bladder base during the pressure pulse. The model does not predict leakage.|La contraction anticipée est appelée « le Knack ». Comparez la position de la base de la vessie pendant la toux. Ce modèle ne prédit pas les fuites.',
        phases: ['At rest|Au repos', 'Preparing|Préparation', 'Cough|Toux', 'Recovery|Retour'],
    },
    {
        name: 'Bowel movement|Évacuation',
        icon: 'waves',
        seconds: 9,
        desc: 'Explore how pressure and muscle relaxation work together to allow stool to pass.|Observez comment la pression et la détente musculaire facilitent ensemble le passage des selles.',
        controls: [
            ['Abdominal pressure|Pression abdominale', 'Resting|Au repos', 'Higher|Plus élevée'],
            ['Outlet relaxation|Détente musculaire', 'Tight|Contracté', 'Relaxed|Relâché'],
        ],
        tip: 'The puborectalis forms a sling around the rectum. As it relaxes, the bend straightens. Compare this with an outlet that stays tight.|Le muscle puborectal forme une sangle autour du rectum. Lorsqu’il se relâche, l’angle s’ouvre. Comparez avec une sortie qui reste contractée.',
        phases: [
            'At rest|Au repos',
            'Relaxing|Détente',
            'Passing|Passage',
            'Recovery|Retour',
            'Restricted|Résistance',
        ],
    },
]
export const parts = [
    [
        'Pelvis|Bassin',
        '#d6b996',
        '#edd7b9',
        'The two hip bones, sacrum and coccyx form a bony ring that anchors the pelvic floor.|Les deux os coxaux, le sacrum et le coccyx forment un anneau où s’attache le plancher pelvien.',
    ],
    [
        'Pelvic floor|Plancher pelvien',
        '#dc616d',
        '#e76b79',
        'These muscles span the base of the pelvis. They help support the pelvic organs and coordinate with the bladder and bowel.|Ces muscles tapissent le fond du bassin. Ils soutiennent les organes et participent au contrôle de la vessie et de l’intestin.',
    ],
    [
        'Bladder|Vessie',
        '#e2a037',
        '#f5b553',
        'The bladder stores urine. Its outlet leads to the urethra, shown here as a short, simplified tube.|La vessie stocke l’urine. Elle se prolonge par l’urètre, représenté ici par un court conduit simplifié.',
    ],
    [
        'Rectum|Rectum',
        '#9076c8',
        '#a589d3',
        'The rectum stores stool before a bowel movement. The lower bend leads into the anal canal.|Le rectum contient les selles avant l’évacuation. Sa courbure inférieure mène au canal anal.',
    ],
    [
        'Anal sphincter|Sphincter anal',
        '#bd638e',
        '#bf608b',
        'A simplified ring represents the muscles around the anal canal that help control the passage of stool.|Un anneau simplifié représente les muscles entourant le canal anal qui contrôlent le passage des selles.',
    ],
    [
        'Diaphragm|Diaphragme',
        '#509dba',
        '#61abc6',
        'This dome-shaped breathing muscle sits below the lungs. It contracts and descends during inhalation.|Ce muscle respiratoire en forme de dôme est situé sous les poumons. Il se contracte et descend à l’inspiration.',
    ],
    [
        'Abdominal wall|Paroi abdominale',
        '#48a89e',
        '#51ada0',
        'The transversus abdominis is shown as the deep muscular layer that wraps around the abdomen.|Le transverse est la couche musculaire profonde qui entoure l’abdomen.',
    ],
    [
        'Lumbar spine|Colonne lombaire',
        '#ac907a',
        '#e6ccb1',
        'The lumbar vertebrae form the lower back above the sacrum.|Les vertèbres lombaires forment le bas du dos au-dessus du sacrum.',
    ],
]
export const views = [
    'Oblique view|Vue oblique',
    'Front view|Vue de face',
    'Side view|Vue de côté',
    'Back view|Vue de dos',
    'Top view|Vue de dessus',
    'Underside|Vue inférieure',
    'Cutaway|Coupe latérale',
    'Free view|Vue libre',
]
export const manual = [
    [
        'Using Pelvic Lab|Utiliser Pelvic Lab',
        'Pick a movement and press Play. Pause or drag the timeline to study a moment. Moving an individual slider pauses the cycle for manual exploration. Press Play to return to the guided cycle.|Choisissez un mouvement puis appuyez sur Lecture. Faites glisser le curseur temporel pour étudier un instant. Les réglages manuels suspendent le cycle. Appuyez sur Lecture pour le reprendre.',
    ],
    [
        'Explore the anatomy|Explorer l’anatomie',
        'Drag to rotate. Scroll or pinch to zoom. Use two fingers or right-drag to pan. With the model focused, use the arrow keys to rotate and + or − to zoom. Use the view menu for a side cutaway.|Faites glisser pour pivoter. Utilisez la molette ou pincez pour zoomer. Déplacez le modèle avec deux doigts ou le bouton droit. Lorsque le modèle est sélectionné, utilisez les flèches pour pivoter et + ou − pour zoomer. Le menu des vues propose une coupe latérale.',
    ],
    [
        'Layers|Couches',
        'Select a structure on the model or in the list to isolate it or change its opacity. The eye hides or shows it. Restore returns to the suggested layers for the current movement.|Sélectionnez une structure sur le modèle ou dans la liste pour l’isoler ou changer son opacité. L’œil règle la visibilité. Rétablir restaure les couches proposées pour le mouvement.',
    ],
    [
        'Teaching model only|Modèle pédagogique',
        'This is a simplified composite of selected anatomy. The bony and muscular reference is from a male atlas. Reproductive structures are omitted. The rectum, sphincter and short urethra are schematic. The bladder was adapted for visibility. Motion and percentages are illustrative, not clinical measurements. This prototype has not been clinically validated and cannot assess your muscles or diagnose a condition.|Il s’agit d’une représentation simplifiée de structures sélectionnées. Les os et muscles proviennent d’un atlas masculin. Les organes reproducteurs sont omis. Le rectum, le sphincter et l’urètre court sont schématiques. La vessie a été adaptée pour la visibilité. Les mouvements et pourcentages sont illustratifs. Ce prototype sans validation clinique ne mesure pas vos muscles et ne permet aucun diagnostic.',
    ],
]

parts.push(
    [
        'Uterus & cervix|Utérus et col',
        '#ad3f67',
        '#c7517a',
        'The uterus sits between the bladder and rectum. The cervix is its lower end, projecting into the upper vagina.|L’utérus se trouve entre la vessie et le rectum. Son extrémité inférieure, le col, fait saillie dans le haut du vagin.',
    ],
    [
        'Vagina|Vagin',
        '#128d91',
        '#36b3ae',
        'The vagina extends from the cervix to the vaginal opening. The bladder lies in front of its anterior wall and the rectum behind its posterior wall.|Le vagin relie le col de l’utérus à l’orifice vaginal. La vessie se trouve devant sa paroi antérieure et le rectum derrière sa paroi postérieure.',
    ],
    [
        'Ovaries|Ovaires',
        '#b77b31',
        '#e4a675',
        'The ovaries lie on either side of the uterus, near the ends of the fallopian tubes.|Les ovaires se situent de chaque côté de l’utérus, près des extrémités des trompes.',
    ],
    [
        'Fallopian tubes|Trompes utérines',
        '#cd637f',
        '#e47a90',
        'The fallopian tubes extend from the upper uterus toward the ovaries.|Les trompes utérines s’étendent de la partie supérieure de l’utérus vers les ovaires.',
    ],
)
scenarios.push({
    name: 'Prolapse|Prolapsus',
    title: 'Pelvic organ prolapse|Prolapsus génital',
    icon: 'prolapse',
    seconds: 8,
    desc: 'Compare the reference position with three examples of reduced pelvic support.|Comparez la position de référence à trois exemples de perte de soutien pelvien.',
    controls: [
        ['Illustrated movement|Mouvement illustré', 'Reference|Référence', 'Full example|Exemple complet'],
    ],
    phases: ['Reference|Référence', 'Displacement|Déplacement', 'Prolapse|Prolapsus', 'Returning|Retour'],
    tip: '',
})
export const examples = [
    [
        'Bladder|Vessie',
        'Cystocele|Cystocèle',
        'The bladder pushes the front wall of the vagina inward. Watch the gold bladder and the teal wall move together.|La vessie fait bomber la paroi antérieure du vagin vers l’intérieur. Suivez la vessie dorée et la paroi turquoise.',
    ],
    [
        'Uterus|Utérus',
        'Uterine prolapse|Prolapsus utérin',
        'The uterus descends. Follow the cervix, its lower end, as it moves toward the vaginal opening.|L’utérus descend. Observez le col, son extrémité inférieure, se rapprocher de l’orifice vaginal.',
    ],
    [
        'Rectum|Rectum',
        'Rectocele|Rectocèle',
        'The rectum bulges against the back wall of the vagina. Watch the purple rectum move toward the bladder.|Le rectum fait bomber la paroi postérieure du vagin. Observez le rectum violet se déplacer vers la vessie.',
    ],
]
manual.splice(
    3,
    1,
    [
        'Female anatomy|Anatomie féminine',
        'The female model includes the uterus, cervix, vagina, ovaries and fallopian tubes. Some views hide structures for clarity. Use Anatomy layers to show them. Basic restores the original simplified anatomy. Selecting Prolapse always opens the female model.|Le modèle féminin comprend l’utérus, le col, le vagin, les ovaires et les trompes. Certaines structures sont masquées pour faciliter la lecture. Affichez-les dans les couches anatomiques. Le modèle de base reprend la version simplifiée. Le mode Prolapsus active le modèle féminin.',
    ],
    [
        'Comparing prolapse|Comparer les prolapsus',
        'Choose an organ and move the slider or press Play. In the side cutaway, a dashed line marks the original outline of the selected organ. Each example shows one pattern on its own. The percentage is a position within the illustration. It does not correspond to a clinical stage, a timeline of disease or a treatment effect. Multiple patterns can occur together.|Choisissez un organe et déplacez le curseur ou lancez la lecture. En coupe latérale, le trait pointillé indique le contour initial de l’organe choisi. Chaque exemple illustre un seul type. Le pourcentage indique une position dans l’animation. Il ne correspond ni à un stade clinique, ni à une évolution dans le temps, ni à un effet du traitement. Plusieurs types peuvent coexister.',
    ],
    [
        'Teaching model only|Modèle pédagogique',
        'This unvalidated teaching model combines adapted atlas anatomy with schematic structures and motion. The female pelvis and reproductive organs come from a female atlas. Pelvic floor muscles were adapted from a male reference, and the rectum, sphincter and urethra are simplified. The bladder and other shapes were adjusted for visibility. The model cannot assess muscle function or diagnose prolapse.|Ce modèle pédagogique sans validation clinique associe des structures anatomiques adaptées à des formes et mouvements schématiques. Le bassin féminin et les organes reproducteurs proviennent d’un atlas féminin. Les muscles pelviens sont adaptés d’une référence masculine. Le rectum, le sphincter et l’urètre sont simplifiés. La vessie et d’autres formes sont ajustées pour la visibilité. Le modèle ne permet ni d’évaluer les muscles ni de diagnostiquer un prolapsus.',
    ],
)

export const abdomen = [12, 14, 13, 6]
parts[6][0] = 'Transversus abdominis|Transverse de l’abdomen'
parts.push(
    [
        'Rectus abdominis|Grand droit',
        '#bc5360',
        '#d66870',
        'These paired muscles run up the front of the abdomen from the pubic bone to the lower ribs and breastbone.|Ces deux muscles remontent du pubis vers les côtes inférieures et le sternum, à l’avant de l’abdomen.',
    ],
    [
        'Internal oblique|Oblique interne',
        '#c59240',
        '#d8a354',
        'This middle layer lies between the external oblique and the transversus abdominis. Hide the external oblique to see it from the side.|Cette couche se trouve entre l’oblique externe et le transverse de l’abdomen. Masquez l’oblique externe pour la voir de côté.',
    ],
    [
        'External oblique|Oblique externe',
        '#d57b56',
        '#e99671',
        'This is the outermost of the three broad muscles along each side of the abdomen. Hide it to reveal the internal oblique.|Ce muscle est le plus superficiel des trois muscles larges de chaque côté de l’abdomen. Masquez-le pour voir l’oblique interne.',
    ],
)
manual.splice(3, 0, [
    'Abdominal muscles|Muscles abdominaux',
    'Use the eye beside Abdominal muscles to show or hide the group. Expand it to study each pair. From the side, hide the external oblique, then the internal oblique to reveal the transversus abdominis. The broad sheets of connective tissue are cut back to expose the rectus. Both models use the same male atlas muscles. The breathing animation illustrates wall movement only.|L’œil à côté de Muscles abdominaux affiche ou masque le groupe. Dépliez-le pour explorer chaque paire. De côté, masquez les obliques externe puis interne pour voir le transverse. Les aponévroses sont partiellement retirées pour montrer le grand droit. Les deux modèles utilisent les mêmes muscles issus d’un atlas masculin. L’animation respiratoire illustre uniquement le mouvement de la paroi.',
])
