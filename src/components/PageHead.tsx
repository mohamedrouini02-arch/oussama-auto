import type { ReactNode } from 'react'

interface PageHeadProps {
    title: string
    /** The page's own area of colour, from the four colours of the home page */
    tone: 'orange' | 'ice' | 'sea' | 'sun'
    /** Cut-out car that drives in beside the title */
    car?: { src: string; width: number; height: number }
    children?: ReactNode
}

export default function PageHead({ title, tone, car, children }: PageHeadProps) {
    return (
        <div className={`page-head tone-${tone} ${car ? 'has-car' : ''}`}>
            <div className="container">
                <div className="page-head-text">
                    <h1>{title}</h1>
                    {children}
                </div>
                {car && <img {...car} alt="" className="page-head-car" />}
            </div>
        </div>
    )
}
