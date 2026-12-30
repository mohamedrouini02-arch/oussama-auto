import { Link } from 'react-router-dom'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { useContent } from '../data/api'
import { usePageMeta } from '../lib/hooks'
import { SOCIAL } from '../lib/site'

export default function About() {
    const { t, tx } = useLanguage()
    const about = useContent().data?.about
    usePageMeta(tx('من نحن', 'À propos'))

    const story = tx(about?.story_ar, about?.story_fr) || t('about.story.p1')
    const mission = tx(about?.mission_ar, about?.mission_fr) || t('about.mission.desc')
    const vision = tx(about?.vision_ar, about?.vision_fr) || t('about.vision.desc')

    const commitments = [
        [tx('نصور السيارة كما هي', 'La voiture telle qu’elle est'), tx('كل سيارة في المخزون لها صورها الخاصة، ومعظمها بالفيديو.', 'Chaque voiture en stock a ses propres photos, et la plupart une vidéo.')],
        [tx('السعر مكتوب', 'Le prix est affiché'), tx('تجد سعر السيارة على الموقع، ثم تستلم عرضاً شاملاً قبل البدء.', 'Vous voyez le prix sur le site, puis vous recevez un devis complet avant de commencer.')],
        [tx('نتابع معك حتى التسليم', 'Un suivi jusqu’à la livraison'), tx('الشحن والجمارك والتوصيل إلى ولايتك.', 'Transport, dédouanement et livraison dans votre wilaya.')],
    ]

    return (
        <>
            <PageHead tone="orange" title={tx('أوسامة أوتو', 'Oussama Auto')} car={{ src: '/cars-cut/sportage.webp', width: 1280, height: 826 }}>
                <p>{story}</p>
            </PageHead>
            <div className="container section about">
                <div>
                    <p>{t('about.story.p2')}</p>
                    <h2>{t('about.mission.title')}</h2>
                    <p>{mission}</p>
                    <h2>{t('about.vision.title')}</h2>
                    <p>{vision}</p>
                    <div className="actions">
                        <Link to="/inventory" className="btn btn-primary">{tx('السيارات المتوفرة', 'Voitures disponibles')}</Link>
                        <a href={SOCIAL.tiktok} target="_blank" rel="noopener noreferrer" className="btn btn-outline">{tx('شاهدنا على تيك توك', 'Nous voir sur TikTok')}</a>
                    </div>
                </div>
                <div className="about-photos">
                    <img src="/photos/sportage-front.webp" width="800" height="1067" alt={tx('كيا سبورتاج بلوحة أوسامة أوتو', 'Kia Sportage avec la plaque Oussama Auto')} />
                    <img src="/photos/seltos-rain.webp" width="960" height="1280" alt={tx('كيا سيلتوس في كوريا', 'Kia Seltos en Corée')} loading="lazy" />
                </div>
            </div>
            <section className="section">
                <dl className="container commitments">
                    {commitments.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}
                </dl>
            </section>
        </>
    )
}
