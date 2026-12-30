import type { ReactNode } from 'react'
import { useLanguage } from '../context/LanguageContext'
import type { Loadable } from '../data/api'
import { useContact } from '../lib/hooks'
import { whatsappLink } from '../lib/site'

interface LoadStateProps<T> {
    resource: Loadable<T>
    children: (data: T) => ReactNode
}

/** Shows placeholders while loading, and a way forward when loading fails. */
export default function LoadState<T>({ resource, children }: LoadStateProps<T>) {
    const { tx } = useLanguage()
    const { whatsapp } = useContact()
    if (resource.data !== null) return <>{children(resource.data)}</>
    if (!resource.failed) {
        return (
            <div className="card-grid" role="status" aria-label={tx('جاري التحميل', 'Chargement')}>
                {[0, 1, 2, 3].map(key => <div key={key} className="placeholder-card" />)}
            </div>
        )
    }
    return (
        <div className="notice">
            <h3>{tx('لم نتمكن من تحميل السيارات', "Les voitures n'ont pas pu être chargées")}</h3>
            <p>{tx('تحقق من اتصالك بالإنترنت ثم أعد المحاولة، أو راسلنا على واتساب ونرسل لك القائمة.', 'Vérifiez votre connexion et réessayez, ou écrivez-nous sur WhatsApp pour recevoir la liste.')}</p>
            <div className="actions">
                <button type="button" className="btn btn-primary" onClick={resource.retry}>{tx('إعادة المحاولة', 'Réessayer')}</button>
                <a className="btn btn-outline" href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer">{tx('واتساب', 'WhatsApp')}</a>
            </div>
        </div>
    )
}
