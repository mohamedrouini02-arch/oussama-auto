/**
 * Price of a car bought in Korea, in dinars, shipping to Algeria included and customs excluded.
 * This file stays on the server: visitors only ever receive the total.
 */
export type Body = 'small' | 'sedan' | 'suv' | 'other'

export interface Rates {
    dzdPerUsdt: number
    krwPerUsdt: number
}

const SHIPPING_USD: Record<Exclude<Body, 'other'>, number> = { small: 1840, sedan: 1940, suv: 2140 }
const PROFIT_USD = 1000
const ROUND_UP_TO = 10_000

const MIN_KRW = 2_000_000
const MAX_KRW = 200_000_000

/** The class decides the shipping cost, so well-known models never depend on the assistant's guess. */
const KNOWN_BODIES: [RegExp, Body][] = [
    [/carnival|staria|starex|porter|bongo|musso|rexton sports|tasman|truck|van\b|bus\b|كرنفال|ستاريا/i, 'other'],
    [/morning|picanto|\bray\b|spark|casper|مورنينغ|كاسبر|سبارك/i, 'small'],
    [/\bk ?[3589]\b|avante|elantra|sonata|grandeur|azera|accent|stinger|\bg ?[789]0\b|sm6|cerato|إلنترا|سوناتا/i, 'sedan'],
    [/seltos|sportage|sorento|tucson|santa ?fe|venue|kona|niro|palisade|mohave|arkana|xm3|qm6|koleos|torres|tivoli|korando|rexton|trax|trailblazer|\bgv ?[678]0\b|سيلتوس|سبورتاج|توسان|سورينتو|سانتافي|أركانا/i, 'suv'],
]

export function bodyOf(model: string, guess: Body): Body {
    return KNOWN_BODIES.find(([pattern]) => pattern.test(model))?.[1] ?? guess
}

export type Quote = { ok: true; dinars: number } | { ok: false; reason: 'price' | 'body' | 'rates' }

export function quote(krw: number, body: Body, rates: Rates): Quote {
    if (!(rates.dzdPerUsdt > 0 && rates.krwPerUsdt > 0)) return { ok: false, reason: 'rates' }
    if (!(krw >= MIN_KRW && krw <= MAX_KRW)) return { ok: false, reason: 'price' }
    if (body === 'other') return { ok: false, reason: 'body' }
    const usdt = krw / rates.krwPerUsdt + SHIPPING_USD[body] + PROFIT_USD
    return { ok: true, dinars: Math.ceil((usdt * rates.dzdPerUsdt) / ROUND_UP_TO) * ROUND_UP_TO }
}

export type Age = 'allowed' | 'check_date' | 'too_old'

/** Algeria accepts cars under 3 years old on arrival, and the car spends about 2 months on the way. */
const MONTHS_ON_THE_WAY = 2

export function ageOf(year: number, month: number | null, today: Date): Age {
    const arrival = today.getUTCFullYear() * 12 + today.getUTCMonth() + MONTHS_ON_THE_WAY
    const ageInMonths = (m: number) => arrival - (year * 12 + m - 1)
    if (month) return ageInMonths(month) < 36 ? 'allowed' : 'too_old'
    if (ageInMonths(1) < 36) return 'allowed'
    return ageInMonths(12) < 36 ? 'check_date' : 'too_old'
}
