import { useRef } from 'react'
import { gsap, MOTION_OK, useGSAP } from '../lib/motion'

/** Large text whose words light up one after the other as the visitor scrolls. */
export default function FillText({ children }: { children: string }) {
    const root = useRef<HTMLParagraphElement>(null)

    useGSAP(
        () => {
            gsap.matchMedia().add(MOTION_OK, () => {
                gsap.fromTo(
                    '.fill-word',
                    { opacity: 0.14 },
                    { opacity: 1, stagger: 0.5, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } },
                )
            })
        },
        { scope: root, dependencies: [children], revertOnUpdate: true },
    )

    // Split by word, never by letter: Arabic letters have to stay joined
    return <p className="fill-text" ref={root}>{children.split(' ').map((word, index) => <span key={index}><span className="fill-word">{word}</span> </span>)}</p>
}
