import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import type { CarData } from '../data/api'
import { yearRange } from '../lib/format'
import { modelCutout } from '../lib/modelCut'
import Photo from './Photo'
import Price from './Price'

export default function ModelCard({ car, inStock = 0 }: { car: CarData; inStock?: number }) {
    const { tx } = useLanguage()
    const name = `${tx(car.brandAr, car.brandFr)} ${tx(car.modelAr, car.modelFr)}`
    const cutout = modelCutout(car.image)

    return (
        <Link to={`/cars/${car.id}`} className="model-card">
            <div className={`model-card-media ${cutout ? 'is-cutout' : ''}`}>
                <span className="model-card-name" dir="ltr" aria-hidden="true">{car.model.replace(/\s*\(.*?\)/, '')}</span>
                {cutout
                    ? <img src={cutout} alt={name} width="1280" height="660" loading="lazy" />
                    : <Photo src={car.image} alt={name} sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 400px" />}
            </div>
            <div className="model-card-body">
                <h3>{name} <span><bdi dir="ltr">{yearRange(car.year, car.endYear)}</bdi></span></h3>
                <ul className="facts">
                    <li>{tx(car.engine, car.engineFr)}</li>
                    <li>{tx(car.transmission, car.transmissionFr)}</li>
                </ul>
                <Price amount={car.priceMin} upTo={car.priceMax} />
                {inStock > 0 && <p className="model-card-stock">{tx(`متوفرة الآن: ${inStock}`, `Disponibles maintenant : ${inStock}`)}</p>}
            </div>
        </Link>
    )
}
