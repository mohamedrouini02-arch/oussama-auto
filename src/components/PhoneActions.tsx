import { Phone } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { displayPhone, whatsappLink } from '../lib/site'
import { WhatsAppIcon } from './BrandIcons'

/** Customers choose how to reach a number: WhatsApp or a call. */
export default function PhoneActions({ phone }: { phone: string }) {
    const { tx } = useLanguage()
    const number = displayPhone(phone)
    const whatsapp = tx('واتساب', 'WhatsApp')
    const call = tx('اتصال', 'Appeler')
    return (
        <div className="phone-actions">
            <a className="btn btn-sm btn-whatsapp" href={whatsappLink(phone)} target="_blank" rel="noopener noreferrer" aria-label={`${whatsapp} ${number}`}><WhatsAppIcon size={18} /> {whatsapp}</a>
            <a className="btn btn-sm btn-outline" href={`tel:${phone}`} aria-label={`${call} ${number}`}><Phone size={17} aria-hidden="true" /> {call}</a>
        </div>
    )
}
