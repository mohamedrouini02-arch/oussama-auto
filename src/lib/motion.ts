import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(useGSAP, ScrollTrigger)
// The address bar of phone browsers changes the height while scrolling. Ignore it, or scenes would jump.
ScrollTrigger.config({ ignoreMobileResize: true })

// Cars and models arrive after the page is built and push the sections below them down.
// Measure the scenes again when that happens, once the visitor stops scrolling.
let measuredHeight = 0
new ResizeObserver(([entry]) => {
    const height = Math.round(entry.contentRect.height)
    if (height === measuredHeight) return
    measuredHeight = height
    ScrollTrigger.refresh(true)
}).observe(document.body)

/** Scroll scenes are only built for visitors who haven't asked for less motion. */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)'

export { gsap, ScrollTrigger, useGSAP }
