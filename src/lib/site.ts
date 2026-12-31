export const SITE_URL = 'https://oussamaauto.com'

/** Used until the CMS "contact" section loads, or when it is missing a value. */
export const DEFAULT_CONTACT = {
    /** The main number: shown first, and the one single call buttons dial */
    phone: '+213792633275',
    phone2: '+213782769427',
    /** Orders and every general WhatsApp button */
    whatsapp: '+213792633275',
    whatsapp_korea: '+821068737079',
    email: 'info@oussamaauto.com',
    address_ar: 'الميلية، جيجل، الجزائر',
    address_fr: 'El Milia, Jijel, Algérie',
}

export const SOCIAL = {
    tiktok: 'https://www.tiktok.com/@oussama..auto',
    facebook: 'https://www.facebook.com/share/1AP9qrFNmu/',
    telegram: 'https://t.me/oussamaauto',
    map: 'https://maps.app.goo.gl/GiNXwTdqgbikJNz59',
}

/** The group's invite link stopped working. Until there is a new one, the button asks us for an invitation. */
const WHATSAPP_GROUP_INVITE = ''

export function whatsappGroupLink(number: string, message: string): string {
    return WHATSAPP_GROUP_INVITE || whatsappLink(number, message)
}

export function whatsappLink(number: string, message?: string): string {
    const base = `https://wa.me/${number.replace(/\D/g, '')}`
    return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

/** +213782769427 → 0782 76 94 27, the way it is written in Algeria. */
export function displayPhone(phone: string): string {
    const local = phone.replace(/\D/g, '').replace(/^213/, '0')
    return /^0\d{9}$/.test(local) ? local.replace(/(\d{4})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4') : phone
}
