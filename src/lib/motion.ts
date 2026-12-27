import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(useGSAP, ScrollTrigger)
// The address bar of phone browsers changes the height while scrolling. Ignore it, or scenes would jump.
ScrollTrigger.config({ ignoreMobileResize: true })

/** Scroll scenes are only built for visitors who haven't asked for less motion. */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)'

export { gsap, ScrollTrigger, useGSAP }
