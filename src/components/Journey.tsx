import { useLanguage } from '../context/LanguageContext'

/** Shares of the bar follow the middle of each range, in days. */
const STAGES = [
    { days: '1–3', weight: 2, ar: 'اختيار السيارة', fr: 'Choix de la voiture' },
    { days: '1–2', weight: 1.5, ar: 'العربون والعقد', fr: 'Acompte et contrat' },
    { days: '25–35', weight: 30, ar: 'الشحن البحري', fr: 'Transport maritime' },
    { days: '5–10', weight: 7.5, ar: 'الجمارك', fr: 'Dédouanement' },
    { days: '1–3', weight: 2, ar: 'التوصيل', fr: 'Livraison' },
]

export default function Journey() {
    const { tx } = useLanguage()
    return (
        <ol className="journey">
            {STAGES.map((stage, index) => (
                <li key={stage.fr} style={{ '--weight': stage.weight } as React.CSSProperties} className={index === 2 ? 'is-sea' : ''}>
                    <span className="journey-bar" />
                    <strong>{tx(stage.ar, stage.fr)}</strong>
                    <span><bdi dir="ltr">{stage.days}</bdi> {tx('يوم', 'jours')}</span>
                </li>
            ))}
        </ol>
    )
}
