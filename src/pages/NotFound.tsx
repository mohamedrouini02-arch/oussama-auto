import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { usePageMeta } from '../lib/hooks'

export default function NotFound() {
    const { tx } = useLanguage()
    usePageMeta(tx('الصفحة غير موجودة', 'Page introuvable'))
    return (
        <div className="container section">
            <div className="notice">
                <h1>{tx('لم نجد هذه الصفحة', 'Page introuvable')}</h1>
                <p>{tx('قد تكون السيارة أزيلت من الموقع أو الرابط غير كامل.', 'La voiture a peut-être été retirée, ou le lien est incomplet.')}</p>
                <div className="actions">
                    <Link to="/inventory" className="btn btn-primary">{tx('السيارات المتوفرة', 'Voitures disponibles')}</Link>
                    <Link to="/" className="btn btn-outline">{tx('الصفحة الرئيسية', 'Accueil')}</Link>
                </div>
            </div>
        </div>
    )
}
