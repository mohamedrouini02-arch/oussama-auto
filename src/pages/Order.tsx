import { useSearchParams } from 'react-router-dom'
import OrderForm from '../components/OrderForm'
import Photo from '../components/Photo'
import Price from '../components/Price'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { useStock } from '../data/api'
import { usePageMeta } from '../lib/hooks'
import { stockName } from '../lib/stock'

export default function Order() {
    const { tx } = useLanguage()
    const [params] = useSearchParams()
    const stockId = params.get('stock')
    const stock = useStock()
    const stockCar = stock.data?.find(car => car.id === stockId && car.status !== 'sold')
    usePageMeta(tx('اطلب سيارة', 'Commander une voiture'))

    // Wait for the chosen car, so the form does not first ask which car it is
    const isWaiting = stockId !== null && !stock.data && !stock.failed

    return (
        <>
            <PageHead tone="orange" title={tx('اطلب سيارتك', 'Commandez votre voiture')} car={{ src: '/models-cut/kia-k5.webp', width: 1280, height: 646 }}>
                <p>{tx('اترك رقمك ونتصل بك خلال 24 ساعة.', 'Laissez votre numéro, nous vous appelons sous 24 h.')}</p>
                {stockCar && (
                    <div className="order-car">
                        {stockCar.photos[0] && <Photo src={stockCar.photos[0]} alt="" sizes="96px" />}
                        <div>
                            <strong><bdi>{stockName(stockCar)}</bdi> {stockCar.year}</strong>
                            <Price amount={stockCar.price} />
                        </div>
                    </div>
                )}
            </PageHead>
            <div className="container narrow lifted">
                {!isWaiting && <OrderForm modelId={params.get('model') ?? undefined} stockCar={stockCar} />}
            </div>
        </>
    )
}
