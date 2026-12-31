import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { useContent } from '../data/api'
import { DEFAULT_CONTACT, SITE_URL } from './site'

const BRAND = { ar: 'أوسامة أوتو', fr: 'Oussama Auto' }

function setMeta(selector: string, attribute: string, value: string) {
    document.head.querySelector(selector)?.setAttribute(attribute, value)
}

/** Sets the browser title, description and canonical address of a page. */
export function usePageMeta(title: string, description?: string) {
    const { language } = useLanguage()
    const { pathname } = useLocation()

    useEffect(() => {
        document.title = title ? `${title} | ${BRAND[language]}` : BRAND[language]
        if (description) setMeta('meta[name="description"]', 'content', description)
        setMeta('link[rel="canonical"]', 'href', SITE_URL + pathname)
    }, [title, description, language, pathname])
}

/** Pass as ref to a message that replaces a long form, or it would appear above the screen. */
export function bringIntoView(element: HTMLElement | null) {
    element?.scrollIntoView({ block: 'nearest' })
}

/** Phones (the first one is the main line), WhatsApp, email and address, as edited in the app. */
export function useContact() {
    const { tx } = useLanguage()
    const edited = useContent().data?.contact ?? {}
    const pick = (key: keyof typeof DEFAULT_CONTACT) => edited[key] || DEFAULT_CONTACT[key]
    return {
        phones: [...new Set([pick('phone'), pick('phone2')].map(phone => phone.replace(/[^\d+]/g, '')))],
        whatsapp: pick('whatsapp'),
        whatsappKorea: pick('whatsapp_korea'),
        email: pick('email'),
        address: tx(pick('address_ar'), pick('address_fr')),
    }
}
