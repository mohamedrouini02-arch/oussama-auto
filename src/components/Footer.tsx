import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { useContact } from '../lib/hooks'
import { displayPhone, SOCIAL, whatsappGroupLink, whatsappLink } from '../lib/site'
import { FacebookIcon, TelegramIcon, TikTokIcon, WhatsAppIcon } from './BrandIcons'
import PhoneActions from './PhoneActions'

export default function Footer() {
    const { tx } = useLanguage()
    const contact = useContact()

    const social = [
        { href: SOCIAL.tiktok, label: 'TikTok', Icon: TikTokIcon },
        { href: SOCIAL.facebook, label: 'Facebook', Icon: FacebookIcon },
        { href: SOCIAL.telegram, label: 'Telegram', Icon: TelegramIcon },
        { href: whatsappGroupLink(contact.whatsapp, tx('السلام عليكم، أريد الانضمام إلى مجموعة واتساب.', 'Bonjour, je souhaite rejoindre le groupe WhatsApp.')), label: tx('مجموعة واتساب', 'Groupe WhatsApp'), Icon: WhatsAppIcon },
    ]

    return (
        <footer className="footer">
            <div className="container footer-grid">
                <div>
                    <img src="/logo-still.svg" alt="Oussama Auto" className="footer-logo" width="812" height="218" loading="lazy" />
                    <p>{tx('استيراد السيارات الكورية والصينية إلى الجزائر، من اختيار السيارة إلى تسليمها.', 'Importation de voitures coréennes et chinoises en Algérie, du choix de la voiture à sa livraison.')}</p>
                </div>
                <nav aria-label={tx('السيارات', 'Voitures')}>
                    <h2>{tx('السيارات', 'Voitures')}</h2>
                    <Link to="/inventory">{tx('السيارات المتوفرة', 'Voitures disponibles')}</Link>
                    <Link to="/cars">{tx('الموديلات والأسعار', 'Modèles et prix')}</Link>
                    <Link to="/order">{tx('اطلب سيارة', 'Commander une voiture')}</Link>
                </nav>
                <nav aria-label={tx('خدمة الزبائن', 'Service client')}>
                    <h2>{tx('خدمة الزبائن', 'Service client')}</h2>
                    <Link to="/tracking">{tx('تتبع طلبك', 'Suivre ma commande')}</Link>
                    <Link to="/shipping-form">{tx('نموذج الشحن', "Formulaire d'expédition")}</Link>
                    <Link to="/documents">{tx('إرسال الوثائق', 'Envoyer mes documents')}</Link>
                    <Link to="/process">{tx('كيف نعمل', 'Comment ça marche')}</Link>
                </nav>
                <div>
                    <h2>{tx('تواصل معنا', 'Contact')}</h2>
                    {contact.phones.map(phone => (
                        <div key={phone} className="footer-phone">
                            <bdi dir="ltr">{displayPhone(phone)}</bdi>
                            <PhoneActions phone={phone} />
                        </div>
                    ))}
                    <a href={whatsappLink(contact.whatsappKorea)} target="_blank" rel="noopener noreferrer">{tx('واتساب كوريا', 'WhatsApp Corée')} <bdi dir="ltr">{contact.whatsappKorea}</bdi></a>
                    <a href={`mailto:${contact.email}`}><bdi dir="ltr">{contact.email}</bdi></a>
                    <a href={SOCIAL.map} target="_blank" rel="noopener noreferrer">{contact.address}</a>
                </div>
            </div>
            <div className="container footer-bottom">
                <p>© {new Date().getFullYear()} Oussama Auto</p>
                <Link to="/privacy">{tx('بياناتك الشخصية', 'Vos données personnelles')}</Link>
                <div className="footer-social">
                    {social.map(({ href, label, Icon }) => <a key={href} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon /></a>)}
                </div>
            </div>
            <p className="footer-name" dir="ltr" aria-hidden="true">OUSSAMA AUTO</p>
        </footer>
    )
}
