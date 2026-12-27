import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import Photo from './Photo'

interface GalleryProps {
    photos: string[]
    video?: string | null
    name: string
    /** Stock photos are taken upright with a phone. Catalogue photos are wide. */
    shape: 'portrait' | 'wide'
}

export default function Gallery({ photos, video, name, shape }: GalleryProps) {
    const { tx, isRTL } = useLanguage()
    const track = useRef<HTMLDivElement>(null)
    const [current, setCurrent] = useState(0)
    const count = photos.length + (video ? 1 : 0)

    const goTo = (index: number) => {
        const slides = track.current
        if (!slides) return
        const target = (index + count) % count
        // In a right-to-left page the browser counts scrollLeft downwards from zero
        slides.scrollTo({ left: target * slides.clientWidth * (isRTL ? -1 : 1), behavior: 'smooth' })
    }

    const onScroll = () => {
        const slides = track.current
        if (slides) setCurrent(Math.round(Math.abs(slides.scrollLeft) / slides.clientWidth))
    }

    if (count === 0) return null
    const Previous = isRTL ? ChevronRight : ChevronLeft
    const Next = isRTL ? ChevronLeft : ChevronRight

    return (
        <div className={`gallery gallery-${shape}`}>
            <div className="gallery-stage">
                <div className="gallery-track" ref={track} onScroll={onScroll} tabIndex={0} role="group" aria-label={tx(`صور ${name}`, `Photos ${name}`)}>
                    {photos.map((photo, index) => (
                        <div className="gallery-slide" key={photo}>
                            <Photo src={photo} alt={`${name} (${index + 1})`} sizes="(max-width: 900px) 100vw, 640px" eager={index === 0} />
                        </div>
                    ))}
                    {video && (
                        <div className="gallery-slide">
                            <video src={photos.length ? video : `${video}#t=0.5`} controls playsInline preload={photos.length ? 'none' : 'metadata'} />
                        </div>
                    )}
                </div>
                {count > 1 && (
                    <>
                        <button type="button" className="gallery-nav gallery-previous" onClick={() => goTo(current - 1)} aria-label={tx('السابق', 'Précédent')}><Previous size={22} /></button>
                        <button type="button" className="gallery-nav gallery-next" onClick={() => goTo(current + 1)} aria-label={tx('التالي', 'Suivant')}><Next size={22} /></button>
                        <span className="gallery-count"><bdi dir="ltr">{current + 1} / {count}</bdi></span>
                    </>
                )}
            </div>
            {count > 1 && (
                <div className="gallery-thumbs">
                    {photos.map((photo, index) => (
                        <button type="button" key={photo} onClick={() => goTo(index)} aria-current={index === current} aria-label={tx(`صورة ${index + 1}`, `Photo ${index + 1}`)}>
                            <Photo src={photo} alt="" sizes="72px" />
                        </button>
                    ))}
                    {video && (
                        <button type="button" className="gallery-thumb-video" onClick={() => goTo(photos.length)} aria-current={current === photos.length}>
                            <Play size={16} fill="currentColor" aria-hidden="true" /> {tx('فيديو', 'Vidéo')}
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
