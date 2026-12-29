/**
 * Price of a car bought in Korea, in dinars, shipping to Algeria included and customs excluded.
 * This file stays on the server: visitors only ever receive the total.
 */
export type Body = 'small' | 'sedan' | 'suv' | 'other'

export interface Rates {
    dzdPerUsdt: number
    krwPerUsdt: number
    /** Dealer fee, transport to the port and export papers, in won. null until the team has set it. */
    koreaCostsKrw: number | null
}

const SHIPPING_USD: Record<Exclude<Body, 'other'>, number> = { small: 1840, sedan: 1940, suv: 2140 }
const PROFIT_USD = 1000
const ROUND_UP_TO = 10_000

const MIN_KRW = 2_000_000
const MAX_KRW = 200_000_000

/** The class decides the shipping cost, so well-known models never depend on the assistant's guess. */
const KNOWN_BODIES: [RegExp, Body][] = [
    [/staria|starex|porter|bongo|musso|rexton sports|tasman|truck|van\b|bus\b|ستاريا/i, 'other'],
    [/morning|picanto|\bray\b|spark|casper|مورنينغ|كاسبر|سبارك/i, 'small'],
    [/\bk ?[3589]\b|avante|elantra|sonata|grandeur|azera|accent|stinger|\bg ?[789]0\b|sm6|cerato|إلنترا|سوناتا/i, 'sedan'],
    [/seltos|sportage|sorento|tucson|santa ?fe|venue|kona|niro|palisade|carnival|mohave|arkana|xm3|qm6|koleos|torres|tivoli|korando|rexton|trax|trailblazer|\bgv ?[678]0\b|سيلتوس|سبورتاج|توسان|سورينتو|سانتافي|أركانا|كرنفال/i, 'suv'],
]

export function bodyOf(model: string, guess: Body): Body {
    return KNOWN_BODIES.find(([pattern]) => pattern.test(model))?.[1] ?? guess
}

export type Quote = { ok: true; dinars: number } | { ok: false; reason: 'price' | 'body' | 'rates' }

export function quote(krw: number, body: Body, rates: Rates): Quote {
    if (!(rates.dzdPerUsdt > 0 && rates.krwPerUsdt > 0) || rates.koreaCostsKrw === null) return { ok: false, reason: 'rates' }
    if (!(krw >= MIN_KRW && krw <= MAX_KRW)) return { ok: false, reason: 'price' }
    if (body === 'other') return { ok: false, reason: 'body' }
    const usdt = (krw + rates.koreaCostsKrw) / rates.krwPerUsdt + SHIPPING_USD[body] + PROFIT_USD
    return { ok: true, dinars: Math.ceil((usdt * rates.dzdPerUsdt) / ROUND_UP_TO) * ROUND_UP_TO }
}

/** What customers paid at customs, in millions of centimes, as told in our own videos. */
const CUSTOMS: [RegExp, number, number][] = [
    [/morning|picanto|spark/i, 47, 53],
    [/arkana|xm3/i, 65, 70],
    [/seltos/i, 60, 75],
    [/\bk3 gt\b/i, 60, 65],
    [/torres/i, 65, 65],
    [/tucson/i, 85, 90],
    [/sportage.*hybrid/i, 85, 90],
    [/\bk5\b/i, 95, 95],
    [/sorento/i, 110, 110],
]

/** Estimated customs in dinars, or null for a model we have no figure for. */
export function customsOf(model: string): { min: number; max: number } | null {
    const known = CUSTOMS.find(([pattern]) => pattern.test(model))
    return known ? { min: known[1] * 10_000, max: known[2] * 10_000 } : null
}

/** The dearest Korean price that keeps the total within a budget in dinars */
export function largestKrw(dinars: number, body: Body, rates: Rates): number {
    if (body === 'other' || rates.koreaCostsKrw === null || !(rates.dzdPerUsdt > 0)) return 0
    return Math.max(0, (dinars / rates.dzdPerUsdt - SHIPPING_USD[body] - PROFIT_USD) * rates.krwPerUsdt - rates.koreaCostsKrw)
}

export type Age = 'allowed' | 'check_date' | 'too_old'

/** Algeria accepts cars under 3 years old on arrival, and the car spends about 2 months on the way. */
export const MONTHS_ON_THE_WAY = 2

export function ageOf(year: number, month: number | null, today: Date): Age {
    const arrival = today.getUTCFullYear() * 12 + today.getUTCMonth() + MONTHS_ON_THE_WAY
    const ageInMonths = (m: number) => arrival - (year * 12 + m - 1)
    if (month) return ageInMonths(month) < 36 ? 'allowed' : 'too_old'
    if (ageInMonths(1) < 36) return 'allowed'
    return ageInMonths(12) < 36 ? 'check_date' : 'too_old'
}
