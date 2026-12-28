import { useState } from 'react'

const WIDTHS = [320, 480, 640, 960, 1280]
const canResize = import.meta.env.PROD && window.location.hostname !== 'localhost'

const encodePath = (path: string) => (path.startsWith('http') ? path : encodeURI(path.startsWith('/') ? path : `/${path}`))

const resized = (src: string, width: number) => `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=75`

interface PhotoProps {
    src: string
    alt: string
    /** Displayed width, in the format of the HTML sizes attribute */
    sizes: string
    eager?: boolean
    className?: string
}

/** Serves a phone-sized version of the photo, and the original if resizing is unavailable. */
export default function Photo({ src, alt, sizes, eager = false, className }: PhotoProps) {
    const [failedSrc, setFailedSrc] = useState('')
    const original = encodePath(src)
    const useResized = canResize && failedSrc !== src

    return (
        <img
            src={useResized ? resized(original, 640) : original}
            srcSet={useResized ? WIDTHS.map(width => `${resized(original, width)} ${width}w`).join(', ') : undefined}
            sizes={useResized ? sizes : undefined}
            alt={alt}
            className={className}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => useResized && setFailedSrc(src)}
        />
    )
}
