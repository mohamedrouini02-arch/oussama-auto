export const SITE_URL = 'https://oussamaauto.com'

/** Used until the CMS "contact" section loads, or when it is missing a value. */
export const DEFAULT_CONTACT = {
    phone: '+213782769427',
    whatsapp: '+821068737079',
    email: 'info@oussamaauto.com',
    address_ar: 'الميلية، جيجل، الجزائر',
    address_fr: 'El Milia, Jijel, Algérie',
}

/** Questions about a car in stock go to the sales line in Algeria. */
export const STOCK_WHATSAPP = '+213782769427'

export const SOCIAL = {
    tiktok: 'https://www.tiktok.com/@oussama..auto',
    facebook: 'https://www.facebook.com/share/1AP9qrFNmu/',
    telegram: 'https://t.me/oussamaauto',
    whatsappGroup: 'https://chat.whatsapp.com/HzmjstGZ89iKCsno9IW9Xk',
    map: 'https://maps.app.goo.gl/Te7cmtU5iBoiRxAv6',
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
