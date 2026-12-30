import { useLanguage } from '../context/LanguageContext'
import { useContact } from '../lib/hooks'
import { whatsappLink } from '../lib/site'
import { WhatsAppIcon } from './BrandIcons'

interface ContinueOnWhatsAppProps {
    reference: string
    /** Left out when the customer did not pick a car */
    car?: string
}

/** After a request is saved, the customer can carry on with the team that handles orders. */
export default function ContinueOnWhatsApp({ reference, car }: ContinueOnWhatsAppProps) {
    const { tx } = useLanguage()
    const { whatsapp } = useContact()
    const message = [
        tx('السلام عليكم، أرسلت طلباً على الموقع.', "Bonjour, j'ai envoyé une demande sur le site."),
        car && tx(`السيارة: ${car}`, `Voiture : ${car}`),
        tx(`رقم المرجع: ${reference}`, `Référence : ${reference}`),
    ].filter(Boolean).join('\n')
    return (
        <a className="btn btn-whatsapp" href={whatsappLink(whatsapp, message)} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={20} /> {tx('أكمل على واتساب', 'Continuer sur WhatsApp')}
        </a>
    )
}
