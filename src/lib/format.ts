import type { Language } from '../i18n'

const groups = new Intl.NumberFormat('fr-FR')

/** 5650000 → "5 650 000". Same digits in both languages. */
export function formatNumber(value: number): string {
    return groups.format(value).replace(/\s/g, '\u00A0')
}

export function currencyLabel(language: Language): string {
    return language === 'ar' ? 'دج' : 'DA'
}

/** Car prices are quoted in Algeria in millions of centimes: 5 650 000 DA → 565. */
export function toMillions(dinars: number): number {
    return Math.round(dinars / 10_000)
}

export function yearRange(year: number, endYear?: number): string {
    return endYear && endYear !== year ? `${year}–${endYear}` : String(year)
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'

/** Returns the phone with separators removed, or null when it can't be a phone number. */
export function normalizePhone(input: string): string | null {
    const latin = input.replace(/[٠-٩]/g, d => String(ARABIC_DIGITS.indexOf(d)))
    const compact = latin.replace(/[\s.\-()]/g, '').replace(/^00/, '+')
    const algerian = compact.replace(/^\+?213(?=[567]\d{8}$)/, '0')
    if (/^0[567]\d{8}$/.test(algerian)) return algerian
    return /^\+\d{9,15}$/.test(compact) ? compact : null
}
