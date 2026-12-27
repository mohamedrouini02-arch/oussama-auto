import { useLanguage } from '../context/LanguageContext'
import { currencyLabel, formatNumber, toMillions } from '../lib/format'

interface PriceProps {
    /** Dinars. null shows "price on request" */
    amount: number | null
    /** Upper end, when the price is a range */
    upTo?: number
    size?: 'normal' | 'large'
}

/** The price the way people say it (millions of centimes), with the exact dinars under it. */
export default function Price({ amount, upTo, size = 'normal' }: PriceProps) {
    const { language, tx } = useLanguage()

    if (amount === null) {
        return <p className={`price price-${size}`}><span className="price-ask">{tx('السعر عند الطلب', 'Prix sur demande')}</span></p>
    }

    const isRange = upTo !== undefined && upTo !== amount
    // Written out in Arabic, because "450 – 940" can be read from either side
    const range = (format: (value: number) => string | number) =>
        isRange ? (
            <><bdi>{format(amount)}</bdi>{tx(' إلى ', ' – ')}<bdi>{format(upTo)}</bdi></>
        ) : (
            <bdi>{format(amount)}</bdi>
        )

    return (
        <p className={`price price-${size}`}>
            <span className="price-main">
                <span>{range(toMillions)}</span> <small>{tx('مليون سنتيم', 'millions de centimes')}</small>
            </span>
            <span className="price-exact">
                {range(formatNumber)} {currencyLabel(language)}
            </span>
            {size === 'large' && (
                <span className="price-terms">{tx('الشحن إلى الجزائر مشمول. الجمارك غير مشمولة.', "Transport jusqu'en Algérie inclus. Douane non incluse.")}</span>
            )}
        </p>
    )
}
