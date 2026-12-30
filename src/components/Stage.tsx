import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { useContent, useStock } from '../data/api'
import { formatNumber, toMillions } from '../lib/format'
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/motion'
import { stockName, type StockCar } from '../lib/stock'

/** Cars cut out of our own stock photos. `faces` is the side the bonnet points to: 1 right, -1 left. */
const SCENES = [
    { model: 'Torres', id: 'b04c7a22-9c14-4d73-aa08-a676f6874716', color: '#ff5a0a', faces: 1, width: 1280, height: 884 },
    { model: 'Tucson', id: 'd4bb52fb-c341-4b3d-a566-7b096274bb26', color: '#cfe0ea', faces: 1, width: 1280, height: 953 },
    { model: 'Sportage', id: 'e1e80ddd-c4b1-4cda-beb2-5985626bb295', color: '#0a3445', faces: 1, width: 1280, height: 826, onDark: true },
    { model: 'Morning', id: 'ee6fb34c-a108-446b-a651-12eceef79579', color: '#ffc53a', faces: -1, width: 1280, height: 904 },
]

/** The photographed car while it is for sale, then another one of the same model. */
function findCar(stock: StockCar[] | null, scene: (typeof SCENES)[number]): StockCar | undefined {
    const available = stock?.filter(car => car.status === 'available') ?? []
    return available.find(car => car.id === scene.id) ?? available.find(car => car.model === scene.model)
}

export default function Stage() {
    const { tx, isRTL } = useLanguage()
    const hero = useContent().data?.hero
    const stock = useStock().data
    const root = useRef<HTMLElement>(null)
    const cars = useMemo(() => SCENES.map(scene => findCar(stock, scene)), [stock])
    const Arrow = isRTL ? ArrowLeft : ArrowRight

    useGSAP(
        () => {
            gsap.matchMedia().add(MOTION_OK, () => {
                const section = root.current!
                section.classList.add('is-live')
                const pick = gsap.utils.selector(section)
                const scenes = pick('.scene') as HTMLElement[]
                const part = (index: number, name: string) => scenes[index].querySelector(name)

                const origin = (index: number) => (SCENES[index].faces === 1 ? '0%' : '100%')

                const timeline = gsap.timeline({
                    defaults: { duration: 0.7 },
                    scrollTrigger: {
                        trigger: section,
                        start: 'top top',
                        end: 'bottom bottom',
                        scrub: 0.5,
                        onUpdate: self => {
                            const scene = Math.round(self.progress * (SCENES.length - 1))
                            section.style.setProperty('--scene', String(scene))
                            section.classList.toggle('dots-light', Boolean(SCENES[scene].onDark))
                        },
                    },
                })

                timeline.to('.stage-headline', { yPercent: -60, autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 0.1)
                for (let next = 1; next < SCENES.length; next++) {
                    const last = next - 1
                    const at = last + 0.15
                    timeline
                        // The next colour opens like a door from the side the next car drives in
                        .fromTo(part(next, '.scene-color'), { clipPath: `circle(0% at ${origin(next)} 62%)` }, { clipPath: `circle(150% at ${origin(next)} 62%)`, ease: 'power1.inOut' }, at)
                        .to(part(last, '.scene-car'), { x: () => SCENES[last].faces * window.innerWidth * 1.15, rotation: SCENES[last].faces * 2, ease: 'power2.in' }, at)
                        .to(part(last, '.scene-name'), { yPercent: -70, autoAlpha: 0, ease: 'power1.in', duration: 0.4 }, at)
                        .to(part(last, '.scene-info'), { y: -24, autoAlpha: 0, duration: 0.25 }, at)
                        .fromTo(part(next, '.scene-name'), { yPercent: 90, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, ease: 'power2.out', duration: 0.45 }, at + 0.4)
                        .fromTo(part(next, '.scene-car'), { x: () => SCENES[next].faces * window.innerWidth * -1.15, rotation: SCENES[next].faces * -2 }, { x: 0, rotation: 0, ease: 'power2.out' }, at + 0.15)
                        .fromTo(part(next, '.scene-info'), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3 }, at + 0.5)
                }
                return () => section.classList.remove('is-live', 'dots-light')
            })
            // The floating WhatsApp button would cover the link to the car. Created last, because the scenes make the section taller
            ScrollTrigger.create({ trigger: root.current, start: 'top bottom', end: 'bottom 70%', toggleClass: 'is-onscreen' })
        },
        { scope: root },
    )

    return (
        <section className="stage" ref={root} style={{ '--scenes': SCENES.length } as React.CSSProperties}>
            <div className="stage-pin">
                <h1 className="stage-headline">
                    {tx(hero?.title1_ar, hero?.title1_fr) || tx('استورد سيارتك الجديدة أو المستعملة مباشرة من', "Importez votre voiture neuve ou d'occasion directement de")}{' '}
                    {tx(hero?.title2_ar, hero?.title2_fr) || tx('كوريا والصين', 'Corée et Chine')}
                </h1>
                {SCENES.map((scene, index) => {
                    const car = cars[index]
                    return (
                        <div className={`scene ${scene.onDark ? 'on-dark' : ''}`} key={scene.model}>
                            <div className="scene-color" style={{ background: scene.color }} />
                            <span className="scene-name" dir="ltr" aria-hidden="true" style={{ '--letters': scene.model.length } as React.CSSProperties}>{scene.model}</span>
                            <div className="scene-car">
                                <img
                                    src={`/cars-cut/${scene.model.toLowerCase()}.webp`}
                                    width={scene.width}
                                    height={scene.height}
                                    alt={tx(`${scene.model} من سياراتنا في كوريا`, `${scene.model}, une de nos voitures en Corée`)}
                                    {...(index === 0 ? { fetchpriority: 'high' } : {})}
                                />
                            </div>
                            <Link className="scene-info" to={car ? `/inventory/${car.id}` : '/order'}>
                                <span>
                                    <strong><bdi>{car ? `${stockName(car)} ${car.year}` : scene.model}</bdi></strong>
                                    {car?.price ? (
                                        <span className="scene-price"><b>{toMillions(car.price)}</b> {tx('مليون', 'millions')}{car.mileage ? <small>{formatNumber(car.mileage)} {tx('كم', 'km')}</small> : null}</span>
                                    ) : (
                                        <span className="scene-price">{stock ? tx('نبحث لك عن مثلها', 'Nous cherchons la même pour vous') : '\u00A0'}</span>
                                    )}
                                </span>
                                <i><Arrow size={24} aria-hidden="true" /></i>
                            </Link>
                        </div>
                    )
                })}
                <div className="stage-dots" aria-hidden="true">{SCENES.map((scene, index) => <i key={scene.model} style={{ '--index': index } as React.CSSProperties} />)}</div>
            </div>
        </section>
    )
}
