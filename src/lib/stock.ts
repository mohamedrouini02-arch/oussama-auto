/**
 * Turns a car_inventory row, typed by hand in the app, into something we can show.
 * Spelling, capitals and spaces vary ("SPORTGE", "kia ", "hyundai tucson / hybrid"),
 * so the model is recognised from brand and model together.
 */

export type StockStatus = 'available' | 'reserved' | 'sold'
export type Origin = 'korean' | 'chinese'
export type Energy = 'petrol' | 'hybrid' | 'electric' | 'diesel'
export type Gearbox = 'automatic' | 'manual'

export interface StockCar {
    id: string
    brand: string
    model: string
    trim: string
    year: number
    color: string
    /** null when missing or clearly mistyped */
    mileage: number | null
    /** Dinars. null when missing or clearly mistyped */
    price: number | null
    origin: Origin | null
    status: StockStatus
    energy: Energy | null
    gearbox: Gearbox | null
    photos: string[]
    video: string | null
    notes: string
    createdAt: string
}

export interface StockRow {
    id: string
    brand: string | null
    model: string | null
    year: number | null
    color: string | null
    mileage: number | null
    selling_price: number | string | null
    currency: string | null
    location: string | null
    status: string | null
    photos_urls: string[] | null
    photos: string[] | null
    video_url: string | null
    notes: string | null
    created_at: string | null
    trim: string | null
    energy: string | null
    transmission: string | null
    country_of_origin: string | null
}

/** Everything the public site needs. Never add buying price, margin, VIN or buyer here. */
export const STOCK_COLUMNS =
    'id,brand,model,year,color,mileage,selling_price,currency,location,status,photos_urls,photos,video_url,notes,created_at,trim,energy,transmission,country_of_origin'

const MEDIA_URL = 'https://lfvjgeeeozvamomgpsjc.supabase.co/storage/v1/object/public/car-media/'

const KNOWN_MODELS: { pattern: RegExp; brand: string; model: string }[] = [
    { pattern: /\bseltos\b/, brand: 'Kia', model: 'Seltos' },
    { pattern: /\bsporta?ge\b/, brand: 'Kia', model: 'Sportage' },
    { pattern: /\bsorento\b/, brand: 'Kia', model: 'Sorento' },
    { pattern: /\bmorn\w*\b/, brand: 'Kia', model: 'Morning' },
    { pattern: /\bk3( cerato)?\b/, brand: 'Kia', model: 'K3' },
    { pattern: /\bk5\b/, brand: 'Kia', model: 'K5' },
    { pattern: /\btucs[ou]n\b/, brand: 'Hyundai', model: 'Tucson' },
    { pattern: /\bsanta ?fe\b/, brand: 'Hyundai', model: 'Santa Fe' },
    { pattern: /\b(elantra|avante)\b/, brand: 'Hyundai', model: 'Elantra' },
    { pattern: /\bvenue\b/, brand: 'Hyundai', model: 'Venue' },
    { pattern: /\bcasper\b/, brand: 'Hyundai', model: 'Casper' },
    { pattern: /\b(arkana|xm3)\b/g, brand: 'Renault', model: 'Arkana' },
    { pattern: /\btorres\b/, brand: 'SsangYong', model: 'Torres' },
    { pattern: /\bspark\b/, brand: 'Chevrolet', model: 'Spark' },
]

const BRAND_WORDS = /\b(kia|hyundai|renault|kgm|mobility|ssangyong|chevrolet)\b/g

const MIN_PLAUSIBLE_PRICE = 1_000_000
const MAX_PLAUSIBLE_MILEAGE = 500_000

const clean = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim()

/** Words become "Premium"; short codes such as NX4, 4WD or T7 stay in capitals. */
const titleCase = (value: string) =>
    clean(value)
        .split(' ')
        .filter(Boolean)
        .map(word => (word.length <= 3 || /\d/.test(word) ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1).toLowerCase()))
        .join(' ')

function identify(brand: string, model: string): { brand: string; model: string; extra: string } {
    const text = clean(`${brand} ${model}`).toLowerCase()
    const known = KNOWN_MODELS.find(entry => text.search(entry.pattern) >= 0)
    if (!known) return { brand: titleCase(brand), model: titleCase(model), extra: '' }
    return {
        brand: known.brand,
        model: known.model,
        extra: titleCase(text.replace(known.pattern, ' ').replace(BRAND_WORDS, ' ')),
    }
}

function detectOrigin(...values: (string | null)[]): Origin | null {
    const text = values.map(clean).join(' ').toLowerCase()
    if (/kor|cor[ée]e|كوري/.test(text)) return 'korean'
    if (/chin|صين/.test(text)) return 'chinese'
    return null
}

function detectEnergy(text: string): Energy | null {
    if (/hybri|هجين|هايبرد/.test(text)) return 'hybrid'
    if (/electri|électri|كهربائي/.test(text)) return 'electric'
    if (/diesel|ديزل|مازوت/.test(text)) return 'diesel'
    if (/essence|petrol|gasoline|بنزين/.test(text)) return 'petrol'
    return null
}

function detectGearbox(text: string): Gearbox | null {
    if (/auto|dct|cvt|أوتوماتيك/.test(text)) return 'automatic'
    if (/manu|يدوي/.test(text)) return 'manual'
    return null
}

function mediaUrl(path: string): string {
    return path.startsWith('http') ? path : MEDIA_URL + path.replace(/^\//, '')
}

function plausible(value: number | string | null, min: number, max: number): number | null {
    const number = Number(value)
    return number >= min && number <= max ? number : null
}

/** A one-word note such as "SIGNATURE" is really the trim level. */
function splitNotes(raw: string): { trim: string; notes: string } {
    const notes = raw
        .replace(/\p{Extended_Pictographic}|\uFE0F/gu, '')
        .split('\n')
        .map(clean)
        .filter(Boolean)
        .join('\n')
    return /^[A-Za-z+\- ]{4,20}$/.test(notes) ? { trim: titleCase(notes), notes: '' } : { trim: '', notes }
}

export function toStockCar(row: StockRow): StockCar {
    const { brand, model, extra } = identify(clean(row.brand), clean(row.model))
    const { trim, notes } = splitNotes(row.notes ?? '')
    const details = [row.brand, row.model, row.energy, row.transmission, row.notes].map(clean).join(' ').toLowerCase()
    const paths = row.photos_urls?.length ? row.photos_urls : (row.photos ?? [])
    const status = clean(row.status).toLowerCase()
    const inDinars = !row.currency || row.currency === 'DZD'

    return {
        id: row.id,
        brand,
        model,
        trim: clean([extra, titleCase(clean(row.trim)) || trim].join(' ')),
        year: row.year ?? 0,
        color: clean(row.color).toLowerCase(),
        mileage: plausible(row.mileage, 1, MAX_PLAUSIBLE_MILEAGE),
        price: inDinars ? plausible(row.selling_price, MIN_PLAUSIBLE_PRICE, Infinity) : null,
        origin: detectOrigin(row.country_of_origin, row.location),
        status: status === 'sold' || status === 'reserved' ? status : 'available',
        energy: detectEnergy(details),
        gearbox: detectGearbox(details),
        photos: paths.filter(Boolean).map(mediaUrl),
        video: row.video_url ? mediaUrl(row.video_url) : null,
        notes,
        createdAt: row.created_at ?? '',
    }
}

export const stockName = (car: Pick<StockCar, 'brand' | 'model'>) => `${car.brand} ${car.model}`

const COLORS: [RegExp, string, string][] = [
    [/blanc|white/, 'أبيض', 'Blanc'],
    [/noir|black/, 'أسود', 'Noir'],
    [/gris|gr[ae]y/, 'رمادي', 'Gris'],
    [/nuit/, 'أزرق ليلي', 'Bleu nuit'],
    [/bl[eo]u/, 'أزرق', 'Bleu'],
    [/vert|green/, 'أخضر', 'Vert'],
    [/cr[eè]me|bag|beige/, 'بيج', 'Beige'],
    [/rouge|red/, 'أحمر', 'Rouge'],
    [/silver|argent/, 'فضي', 'Argent'],
]

export function colorName(color: string, language: 'ar' | 'fr'): string {
    const match = COLORS.find(([pattern]) => pattern.test(color))
    if (!match) return titleCase(color)
    return language === 'ar' ? match[1] : match[2]
}

export const ENERGY_LABEL: Record<Energy, { ar: string; fr: string }> = {
    petrol: { ar: 'بنزين', fr: 'Essence' },
    hybrid: { ar: 'هجين', fr: 'Hybride' },
    electric: { ar: 'كهربائي', fr: 'Électrique' },
    diesel: { ar: 'ديزل', fr: 'Diesel' },
}

export const GEARBOX_LABEL: Record<Gearbox, { ar: string; fr: string }> = {
    automatic: { ar: 'أوتوماتيك', fr: 'Automatique' },
    manual: { ar: 'يدوي', fr: 'Manuelle' },
}
