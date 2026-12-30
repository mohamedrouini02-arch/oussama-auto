import emailjs from '@emailjs/browser'
import { Mail, MapPin } from 'lucide-react'
import { useState } from 'react'
import { WhatsAppIcon } from '../components/BrandIcons'
import PageHead from '../components/PageHead'
import PhoneActions from '../components/PhoneActions'
import { useLanguage } from '../context/LanguageContext'
import { bringIntoView, useContact, usePageMeta } from '../lib/hooks'
import { displayPhone, SOCIAL, whatsappLink } from '../lib/site'
import { supabase } from '../lib/supabase'

const EMAILJS_SERVICE_ID = 'service_d87hn7i'
const EMAILJS_TEMPLATE_ID = 'template_535lqd7'
const EMAILJS_PUBLIC_KEY = 'v00jNbJkzIBI1HQyE'

const EMPTY = { name: '', phone: '', email: '', subject: '', message: '' }

export default function Contact() {
    const { tx } = useLanguage()
    const contact = useContact()
    const [form, setForm] = useState(EMPTY)
    const [status, setStatus] = useState<'editing' | 'sending' | 'failed' | 'sent'>('editing')
    usePageMeta(tx('تواصل معنا', 'Contact'))

    const update = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = event.target
        setForm(previous => ({ ...previous, [name]: value }))
    }

    const submit = async (event: React.FormEvent) => {
        event.preventDefault()
        setStatus('sending')
        const { error } = await supabase.from('contacts').insert(form)
        if (error) {
            console.error('Message not saved:', error)
            setStatus('failed')
            return
        }
        setStatus('sent')
        setForm(EMPTY)
        emailjs
            .send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                { from_name: form.name, from_email: form.email || 'غير محدد', phone: form.phone, subject: form.subject, message: form.message },
                EMAILJS_PUBLIC_KEY,
            )
            .catch(emailError => console.error('Email notification failed:', emailError))
    }

    const channels = [
        { href: whatsappLink(contact.whatsappKorea), Icon: WhatsAppIcon, label: tx('واتساب كوريا', 'WhatsApp Corée'), value: contact.whatsappKorea, ltr: true },
        { href: `mailto:${contact.email}`, Icon: Mail, label: tx('البريد الإلكتروني', 'Email'), value: contact.email, ltr: true },
        { href: SOCIAL.map, Icon: MapPin, label: tx('العنوان', 'Adresse'), value: contact.address, ltr: false },
    ]

    const subjects = [
        ['inquiry', tx('استفسار عام', 'Question générale')],
        ['quote', tx('طلب عرض سعر', 'Demande de devis')],
        ['tracking', tx('تتبع طلب', 'Suivi de commande')],
        ['complaint', tx('شكوى', 'Réclamation')],
        ['other', tx('أخرى', 'Autre')],
    ]

    return (
        <>
        <PageHead tone="sun" title={tx('تواصل معنا', 'Contactez-nous')}>
            <p>{tx('أسرع طريقة هي واتساب.', 'Le plus rapide est WhatsApp.')}</p>
        </PageHead>
        <div className="container order-layout lifted">
            <div>
                <ul className="channels">
                    {contact.phones.map(phone => (
                        <li key={phone} className="channel-phone">
                            <strong><bdi dir="ltr">{displayPhone(phone)}</bdi></strong>
                            <PhoneActions phone={phone} />
                        </li>
                    ))}
                    {channels.map(({ href, Icon, label, value, ltr }) => (
                        <li key={href}>
                            <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                                <Icon size={22} /> <span>{label}</span> <strong><bdi dir={ltr ? 'ltr' : undefined}>{value}</bdi></strong>
                            </a>
                        </li>
                    ))}
                </ul>
                <h2 className="hours-title">{tx('ساعات العمل', "Heures d'ouverture")}</h2>
                <dl className="specs hours">
                    <div><dt>{tx('الأحد إلى الخميس', 'Dimanche à jeudi')}</dt><dd><bdi dir="ltr">9:00 – 18:00</bdi></dd></div>
                    <div><dt>{tx('السبت', 'Samedi')}</dt><dd><bdi dir="ltr">10:00 – 16:00</bdi></dd></div>
                    <div><dt>{tx('الجمعة', 'Vendredi')}</dt><dd>{tx('مغلق', 'Fermé')}</dd></div>
                </dl>
            </div>
            {status === 'sent' ? (
                <div className="order-done" ref={bringIntoView} role="status">
                    <h2>{tx('وصلتنا رسالتك', 'Message bien reçu')}</h2>
                    <p>{tx('سنرد عليك قريباً.', 'Nous vous répondons rapidement.')}</p>
                    <button type="button" className="link-button" onClick={() => setStatus('editing')}>{tx('إرسال رسالة أخرى', 'Envoyer un autre message')}</button>
                </div>
            ) : (
                <form className="order-form" onSubmit={submit}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="contact-name">{tx('الاسم الكامل', 'Nom complet')}</label>
                        <input id="contact-name" name="name" className="form-input" autoComplete="name" value={form.name} onChange={update} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label" htmlFor="contact-phone">{tx('رقم الهاتف', 'Téléphone')}</label>
                        <input id="contact-phone" name="phone" type="tel" dir="ltr" className="form-input" autoComplete="tel" value={form.phone} onChange={update} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label" htmlFor="contact-email">{tx('البريد الإلكتروني', 'Email')} <span>{tx('(اختياري)', '(facultatif)')}</span></label>
                        <input id="contact-email" name="email" type="email" dir="ltr" className="form-input" autoComplete="email" value={form.email} onChange={update} />
                    </div>
                    <div className="form-group">
                        <label className="form-label" htmlFor="contact-subject">{tx('الموضوع', 'Sujet')}</label>
                        <select id="contact-subject" name="subject" className="form-select" value={form.subject} onChange={update} required>
                            <option value="">{tx('اختر الموضوع', 'Choisissez le sujet')}</option>
                            {subjects.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </div>
                    <div className="form-group form-wide">
                        <label className="form-label" htmlFor="contact-message">{tx('الرسالة', 'Message')}</label>
                        <textarea id="contact-message" name="message" className="form-textarea" rows={5} value={form.message} onChange={update} required />
                    </div>
                    <div className="form-wide">
                        {status === 'failed' && <p className="form-failed" role="alert">{tx('لم تُرسل الرسالة. تحقق من اتصالك وأعد المحاولة، أو راسلنا على واتساب.', "Le message n'est pas parti. Vérifiez votre connexion et réessayez, ou écrivez-nous sur WhatsApp.")}</p>}
                        <button type="submit" className="btn btn-primary btn-lg w-full" disabled={status === 'sending'}>{status === 'sending' ? tx('جاري الإرسال...', 'Envoi en cours...') : tx('إرسال الرسالة', 'Envoyer le message')}</button>
                    </div>
                </form>
            )}
        </div>
        </>
    )
}
