import { Link } from 'react-router-dom'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { usePageMeta } from '../lib/hooks'

export default function NotFound() {
    const { tx } = useLanguage()
    usePageMeta(tx('الصفحة غير موجودة', 'Page introuvable'))
    return (
        <PageHead tone="orange" title={tx('لم نجد هذه الصفحة', 'Page introuvable')} car={{ src: '/models-cut/hyundai-venue.webp', width: 1280, height: 623 }}>
                <p>{tx('قد تكون السيارة أزيلت من الموقع أو الرابط غير كامل.', 'La voiture a peut-être été retirée, ou le lien est incomplet.')}</p>
                <div className="actions">
                    <Link to="/inventory" className="btn btn-dark">{tx('السيارات المتوفرة', 'Voitures disponibles')}</Link>
                    <Link to="/" className="btn btn-white">{tx('الصفحة الرئيسية', 'Accueil')}</Link>
                </div>
        </PageHead>
    )
}
