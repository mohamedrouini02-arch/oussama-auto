import type Lenis from 'lenis'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/** Eases mouse wheel scrolling. Touch screens already scroll smoothly, so they never load this. */
export default function SmoothScroll() {
    const { pathname } = useLocation()
    const lenis = useRef<Lenis | null>(null)

    useEffect(() => {
        const wantsIt = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches
        if (!wantsIt) return
        let active = true
        import('lenis').then(({ default: LenisScroll }) => {
            if (active) lenis.current = new LenisScroll({ autoRaf: true, anchors: true, lerp: 0.11 })
        })
        return () => {
            active = false
            lenis.current?.destroy()
            lenis.current = null
        }
    }, [])

    useEffect(() => lenis.current?.scrollTo(0, { immediate: true, force: true }), [pathname])

    return null
}
