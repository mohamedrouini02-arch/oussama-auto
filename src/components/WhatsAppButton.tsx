import { matchPath, useLocation } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { useContact } from '../lib/hooks'
import { whatsappLink } from '../lib/site'
import { WhatsAppIcon } from './BrandIcons'

/** Pages with their own WhatsApp button or a form to finish */
const HIDDEN_ON = ['/inventory/:id', '/cars/:id', '/order', '/contact', '/shipping-form', '/documents']

export default function WhatsAppButton() {
    const { tx } = useLanguage()
    const { pathname } = useLocation()
    const { whatsapp } = useContact()

    if (HIDDEN_ON.some(path => matchPath(path, pathname))) return null

    const message = tx('السلام عليكم، أريد الاستفسار عن استيراد سيارة.', "Bonjour, je souhaite me renseigner sur l'importation d'une voiture.")
    return (
        <aside aria-label={tx('واتساب', 'WhatsApp')}>
            <a href={whatsappLink(whatsapp, message)} target="_blank" rel="noopener noreferrer" className="whatsapp-float" aria-label={tx('راسلنا على واتساب', 'Écrivez-nous sur WhatsApp')}>
                <WhatsAppIcon size={28} />
            </a>
        </aside>
    )
}
