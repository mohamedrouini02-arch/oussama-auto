import type Lenis from 'lenis'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const SETTLE_TIME = 3000
// The first page of every visit has the same key, so the path is part of the name
const storageKey = (key: string, pathname: string) => `scroll:${key}:${pathname}`

// Reloading keeps the visitor's place. Opening a link does not.
const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
if (entry?.type === 'navigate') sessionStorage.removeItem(storageKey('default', window.location.pathname))

/**
 * A new page starts at the top. Going back returns to the place the visitor left,
 * so they don't lose the car they were looking at in the list.
 * With a mouse, the wheel is eased as well. Touch screens already scroll smoothly.
 */
export default function PageScroll() {
    const { key, pathname } = useLocation()
    const navigation = useNavigationType()
    const lenis = useRef<Lenis | null>(null)

    const jumpTo = (top: number) => {
        if (lenis.current) {
            // It still knows the length of the previous page
            lenis.current.resize()
            lenis.current.scrollTo(top, { immediate: true, force: true })
        } else {
            window.scrollTo(0, top)
        }
    }

    useEffect(() => {
        window.history.scrollRestoration = 'manual'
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

    useLayoutEffect(() => {
        const saved = navigation === 'POP' ? Number(sessionStorage.getItem(storageKey(key, pathname))) : 0
        if (!saved) {
            jumpTo(0)
            return
        }
        // Cars and photos may still be loading above that place. Hold it until the page has settled.
        const startedAt = performance.now()
        let frame = 0
        let heightBefore = 0
        const hold = () => {
            const height = document.documentElement.scrollHeight
            if (height !== heightBefore) jumpTo(saved)
            heightBefore = height
            if (performance.now() - startedAt < SETTLE_TIME) frame = requestAnimationFrame(hold)
        }
        const stop = () => cancelAnimationFrame(frame)
        hold()
        const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown']
        inputs.forEach(name => window.addEventListener(name, stop, { passive: true }))
        return () => {
            stop()
            inputs.forEach(name => window.removeEventListener(name, stop))
        }
        // Filters change the address of the same page, and must not move it
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname])

    useLayoutEffect(() => {
        const save = () => sessionStorage.setItem(storageKey(key, pathname), String(Math.round(window.scrollY)))
        window.addEventListener('scrollend', save)
        window.addEventListener('pagehide', save)
        document.addEventListener('click', save, true)
        return () => {
            window.removeEventListener('scrollend', save)
            window.removeEventListener('pagehide', save)
            document.removeEventListener('click', save, true)
        }
    }, [key, pathname])

    return null
}
