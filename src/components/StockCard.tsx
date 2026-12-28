import { Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { formatNumber } from '../lib/format'
import { colorName, ENERGY_LABEL, stockName, type StockCar } from '../lib/stock'
import Photo from './Photo'
import Price from './Price'

export default function StockCard({ car, eager }: { car: StockCar; eager?: boolean }) {
    const { language, tx } = useLanguage()
    const facts = [
        car.mileage !== null && `${formatNumber(car.mileage)} ${tx('كم', 'km')}`,
        car.energy && ENERGY_LABEL[car.energy][language],
        car.color && colorName(car.color, language),
    ].filter((fact): fact is string => Boolean(fact))

    return (
        <Link to={`/inventory/${car.id}`} className={`stock-card is-${car.status}`}>
            <div className="stock-card-media">
                {car.photos[0] ? (
                    <Photo src={car.photos[0]} alt={`${stockName(car)} ${car.year}`} sizes="(max-width: 640px) 50vw, (max-width: 1000px) 33vw, 300px" eager={eager} />
                ) : car.video ? (
                    <span className="stock-card-watch"><Play size={28} fill="currentColor" aria-hidden="true" /> {tx('شاهد فيديو السيارة', 'Voir la vidéo')}</span>
                ) : null}
                {car.status !== 'available' && (
                    <span className="stock-card-status">
                        {car.status === 'sold' ? tx('بيعت', 'Vendue') : tx('محجوزة', 'Réservée')}
                    </span>
                )}
                {car.photos[0] && car.video && car.status !== 'sold' && (
                    <span className="stock-card-video"><Play size={12} fill="currentColor" aria-hidden="true" /> {tx('فيديو', 'Vidéo')}</span>
                )}
            </div>
            <div className="stock-card-body">
                <h3><bdi>{stockName(car)}</bdi> <span>{car.year}</span></h3>
                {car.trim && <p className="stock-card-trim"><bdi>{car.trim}</bdi></p>}
                <ul className="facts">{facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
                {car.status !== 'sold' && <Price amount={car.price} />}
            </div>
        </Link>
    )
}
