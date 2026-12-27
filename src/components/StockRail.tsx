import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import type { StockCar } from '../lib/stock'
import { BUDGET_BANDS, findBand, inBand } from '../lib/budget'
import StockCard from './StockCard'

/** Cars in stock, side by side, filtered by budget on the spot. */
export default function StockRail({ cars }: { cars: StockCar[] }) {
    const { tx, isRTL } = useLanguage()
    const [bandId, setBandId] = useState<string | null>(null)
    const rail = useRef<HTMLDivElement>(null)
    const band = findBand(bandId)
    const shown = band ? cars.filter(car => inBand(car.price, band)) : cars

    const choose = (id: string | null) => {
        setBandId(id)
        rail.current?.scrollTo({ left: 0 })
    }
    const slide = (direction: 1 | -1) => {
        const element = rail.current
        element?.scrollBy({ left: direction * (isRTL ? -1 : 1) * element.clientWidth * 0.8, behavior: 'smooth' })
    }

    return (
        <>
            <div className="container rail-bar">
                <div className="pills" role="group" aria-label={tx('الميزانية', 'Budget')}>
                    <button type="button" aria-pressed={!band} onClick={() => choose(null)}>{tx('الكل', 'Toutes')} <span>{cars.length}</span></button>
                    {BUDGET_BANDS.map(option => (
                        <button type="button" key={option.id} aria-pressed={bandId === option.id} onClick={() => choose(option.id)}>
                            {tx(option.ar, option.fr)} <span>{cars.filter(car => inBand(car.price, option)).length}</span>
                        </button>
                    ))}
                </div>
                <div className="rail-arrows">
                    <button type="button" onClick={() => slide(-1)} aria-label={tx('السابق', 'Précédent')}>{isRTL ? <ChevronRight /> : <ChevronLeft />}</button>
                    <button type="button" onClick={() => slide(1)} aria-label={tx('التالي', 'Suivant')}>{isRTL ? <ChevronLeft /> : <ChevronRight />}</button>
                </div>
            </div>
            <div className="rail" ref={rail} key={bandId}>
                {shown.map(car => <StockCard key={car.id} car={car} />)}
                <Link className="rail-more" to={shown.length > 0 ? '/inventory' : `/cars?budget=${bandId}`}>
                    {shown.length > 0
                        ? tx('كل السيارات المتوفرة', 'Toutes les voitures disponibles')
                        : tx('لا توجد سيارة بهذه الميزانية الآن. شاهد ما يمكننا استيراده لك.', "Aucune voiture à ce budget pour l'instant. Voyez ce que nous pouvons importer.")}
                </Link>
            </div>
        </>
    )
}
