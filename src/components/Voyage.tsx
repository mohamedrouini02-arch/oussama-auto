import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/motion'
import land from '../data/voyageLand.json'

type Point = [number, number]

/** Longitude and latitude along the usual sea lane, from Incheon to Djen Djen */
const ROUTE: Point[] = [
    [126.5, 37.35], [125.4, 34.6], [122.9, 30.2], [119.9, 24.4], [114, 17.5], [109.8, 9.6], [105.4, 3.4], [103.6, 1.15],
    [100.6, 3.3], [96.4, 6], [88, 5.7], [80.3, 5.5], [71, 8.6], [60, 12], [51, 12.5], [44.6, 12], [43.2, 12.9], [40.6, 16.6],
    [37.3, 22.4], [34.3, 27.2], [32.6, 29.9], [32.4, 31.6], [27, 33.4], [19.5, 34.8], [13, 36.9], [10.4, 38], [7.4, 37.4], [5.85, 36.85],
]

const STAGES = [
    { until: 0.16, days: '1–3', ar: 'تختار السيارة', fr: 'Vous choisissez la voiture', noteAr: 'بصور وفيديو من عندنا في كوريا', noteFr: 'Avec nos photos et vidéos de Corée' },
    { until: 0.28, days: '1–2', ar: 'العربون والعقد', fr: 'Acompte et contrat', noteAr: 'ثم نشتري السيارة باسمك', noteFr: 'Puis nous achetons la voiture à votre nom' },
    { until: 0.8, days: '25–35', ar: 'السيارة في البحر', fr: 'La voiture est en mer', noteAr: 'من ميناء إنشيون إلى الجزائر', noteFr: "Du port d'Incheon à l'Algérie" },
    { until: 0.91, days: '5–10', ar: 'الجمارك', fr: 'La douane', noteAr: 'نتابع الإجراءات معك', noteFr: 'Nous suivons les démarches avec vous' },
    { until: 2, days: '1–3', ar: 'تستلم سيارتك', fr: 'Vous récupérez la voiture', noteAr: 'في ولايتك', noteFr: 'Dans votre wilaya' },
]
const SAIL_FROM = 0.26
const SAIL_UNTIL = 0.8

const project = ([longitude, latitude]: Point): Point => [
    longitude,
    -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360)),
]

/** Rounds the corners of the route (Catmull-Rom), then measures it. */
function buildRoute() {
    const nodes = ROUTE.map(project)
    const points: Point[] = []
    for (let i = 0; i < nodes.length - 1; i++) {
        const [a, b, c, d] = [nodes[Math.max(i - 1, 0)], nodes[i], nodes[i + 1], nodes[Math.min(i + 2, nodes.length - 1)]]
        for (let step = 0; step < 10; step++) {
            const t = step / 10
            const at = (axis: 0 | 1) =>
                0.5 * (2 * b[axis] + (c[axis] - a[axis]) * t + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3)
            points.push([at(0), at(1)])
        }
    }
    points.push(nodes[nodes.length - 1])
    const lengths = [0]
    for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
    return { points, lengths, total: lengths[lengths.length - 1] }
}

interface Coast { path: Path2D; left: number; right: number; top: number; bottom: number }

/** One shape per coast, with its limits, so that only the land on screen is drawn. */
function buildLand(): Coast[] {
    return (land as number[][]).map(ring => {
        const coast: Coast = { path: new Path2D(), left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
        for (let i = 0; i < ring.length; i += 2) {
            const [x, y] = project([ring[i] / 10, ring[i + 1] / 10])
            if (i === 0) coast.path.moveTo(x, y)
            else coast.path.lineTo(x, y)
            coast.left = Math.min(coast.left, x)
            coast.right = Math.max(coast.right, x)
            coast.top = Math.min(coast.top, y)
            coast.bottom = Math.max(coast.bottom, y)
        }
        coast.path.closePath()
        return coast
    })
}

const clamp = gsap.utils.clamp(0, 1)
const smooth = (t: number) => t * t * (3 - 2 * t)

/** A map whose camera follows the ship. Drawn on canvas, only when the scroll position changes. */
export default function Voyage({ linkToSteps = false }: { linkToSteps?: boolean }) {
    const { tx, language } = useLanguage()
    const root = useRef<HTMLElement>(null)
    const canvas = useRef<HTMLCanvasElement>(null)

    useGSAP(
        () => {
            const context = canvas.current!.getContext('2d')!
            const route = buildRoute()
            const coasts = buildLand()
            const state = { progress: 0 }
            const captions = gsap.utils.toArray<HTMLElement>('.voyage-stage')
            const ports = [
                { at: project(ROUTE[0]), label: tx('إنشيون', 'Incheon') },
                { at: project(ROUTE[ROUTE.length - 1]), label: tx('جن جن، جيجل', 'Djen Djen, Jijel') },
            ]
            let width = 0
            let height = 0
            let shown = -1

            const draw = () => {
                const sailed = smooth(clamp((state.progress - SAIL_FROM) / (SAIL_UNTIL - SAIL_FROM)))
                const distance = sailed * route.total
                let index = route.lengths.findIndex(length => length >= distance)
                index = Math.max(index, 1)
                const rest = (distance - route.lengths[index - 1]) / (route.lengths[index] - route.lengths[index - 1])
                const [from, to] = [route.points[index - 1], route.points[index]]
                const ship: Point = [from[0] + (to[0] - from[0]) * rest, from[1] + (to[1] - from[1]) * rest]

                // Close on the two ports, wide in the open sea
                const openSea = Math.sin(Math.PI * sailed)
                const isPhone = width < 760
                const degreesAcross = isPhone ? 17 + 40 * openSea : 34 + 74 * openSea
                const scale = width / degreesAcross
                const centerX = width / 2
                const centerY = height * (isPhone ? 0.36 : 0.44)
                const toScreen = (point: Point): Point => [centerX + (point[0] - ship[0]) * scale, centerY + (point[1] - ship[1]) * scale]

                context.clearRect(0, 0, width, height)
                context.save()
                context.translate(centerX, centerY)
                context.scale(scale, scale)
                context.translate(-ship[0], -ship[1])
                context.fillStyle = '#1a5a70'
                const left = ship[0] - centerX / scale
                const top = ship[1] - centerY / scale
                for (const coast of coasts) {
                    const isVisible = coast.right > left && coast.left < left + width / scale && coast.bottom > top && coast.top < top + height / scale
                    if (isVisible) context.fill(coast.path)
                }

                context.lineCap = 'round'
                context.lineJoin = 'round'
                context.lineWidth = 2.5 / scale
                context.strokeStyle = 'rgba(255,255,255,.28)'
                context.setLineDash([0.1 / scale, 9 / scale])
                context.beginPath()
                route.points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)))
                context.stroke()

                context.setLineDash([])
                context.lineWidth = 5 / scale
                context.strokeStyle = '#ff5a0a'
                context.beginPath()
                context.moveTo(...route.points[0])
                for (let i = 1; i < index; i++) context.lineTo(...route.points[i])
                context.lineTo(...ship)
                context.stroke()
                context.restore()

                context.font = `600 ${isPhone ? 15 : 18}px "Readex Pro Variable", sans-serif`
                context.textAlign = 'center'
                for (const port of ports) {
                    const [x, y] = toScreen(port.at)
                    context.fillStyle = '#fff'
                    context.beginPath()
                    context.arc(x, y, 6, 0, Math.PI * 2)
                    context.fill()
                    context.fillText(port.label, x, y + (isPhone ? 42 : 48))
                }

                context.fillStyle = 'rgba(255,90,10,.25)'
                context.beginPath()
                context.arc(centerX, centerY, 24, 0, Math.PI * 2)
                context.fill()
                context.fillStyle = '#ff5a0a'
                context.beginPath()
                context.arc(centerX, centerY, 12, 0, Math.PI * 2)
                context.fill()

                const current = STAGES.findIndex(stage => state.progress < stage.until)
                if (current !== shown) {
                    shown = current
                    captions.forEach((caption, i) => caption.classList.toggle('is-current', i === current))
                }
            }

            const resize = () => {
                const ratio = Math.min(window.devicePixelRatio || 1, 2)
                width = canvas.current!.clientWidth
                height = canvas.current!.clientHeight
                canvas.current!.width = width * ratio
                canvas.current!.height = height * ratio
                context.setTransform(ratio, 0, 0, ratio, 0, 0)
                draw()
            }

            const observer = new ResizeObserver(resize)
            observer.observe(canvas.current!)
            document.fonts.ready.then(draw)

            const media = gsap.matchMedia()
            media.add(MOTION_OK, () => {
                root.current!.classList.add('is-live')
                gsap.to(state, {
                    progress: 1,
                    ease: 'none',
                    onUpdate: draw,
                    scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
                })
                ScrollTrigger.sort()
                return () => root.current?.classList.remove('is-live')
            })
            media.add('(prefers-reduced-motion: reduce)', () => {
                state.progress = 0.55
                draw()
            })
            return () => observer.disconnect()
        },
        { scope: root, dependencies: [language], revertOnUpdate: true },
    )

    return (
        <section className="voyage" ref={root}>
            <div className="voyage-pin">
                <canvas ref={canvas} aria-hidden="true" />
                <h2>{tx('من كوريا إلى باب بيتك في 35 إلى 50 يوماً', 'De la Corée à chez vous en 35 à 50 jours')}</h2>
                <ol>
                    {STAGES.map(stage => (
                        <li className="voyage-stage" key={stage.fr}>
                            <span className="voyage-days"><b dir="ltr">{stage.days}</b> {tx('يوم', 'jours')}</span>
                            <strong>{tx(stage.ar, stage.fr)}</strong>
                            <span>{tx(stage.noteAr, stage.noteFr)}</span>
                        </li>
                    ))}
                </ol>
                {linkToSteps && <Link to="/process" className="btn btn-glass">{tx('المراحل والوثائق', 'Étapes et documents')}</Link>}
            </div>
        </section>
    )
}
