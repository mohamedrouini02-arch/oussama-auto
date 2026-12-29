/**
 * Looks up current listings on Encar, only when a visitor asks for a model.
 * It reads one page of search results and keeps no copy beyond a short cache: no photos,
 * no seller details. If Encar refuses, we stop there and the assistant uses our own prices.
 */
export interface KoreanCar {
    id: string
    name: string
    year: number
    month: number
    mileage: number
    fuel: string
    priceKrw: number
}

interface SearchRow {
    Id: string
    Model?: string
    Badge?: string
    /** 202406 is June 2024 */
    Year?: number
    Mileage?: number
    FuelType?: string
    /** In units of 10,000 won */
    Price?: number
    SellType?: string
}

const SEARCH_URL = 'https://api.encar.com/search/car/list/general'
const RESULTS = 50
const TIMEOUT_MS = 8_000
const CACHE_MS = 30 * 60_000
const cache = new Map<string, { at: number; cars: KoreanCar[] }>()

const ORDINARY_SALE = '일반'
/** A city car sold as "van" has no rear seats, so its low price would mislead a visitor */
const CARGO_VERSION = /(^|\s)밴(\s|$)/
const isPlainName = (value: string) => /^[가-힣A-Za-z0-9 -]{1,30}(\([가-힣A-Za-z0-9 ]{1,20}\))?$/.test(value)
/** Encar's query language marks a closing bracket inside a name as "_)" */
const inQuery = (name: string) => name.replace(')', '_)')

function toCar(row: SearchRow): KoreanCar | null {
    const date = Math.round(row.Year ?? 0)
    if (CARGO_VERSION.test(row.Badge ?? '')) return null
    if (!row.Id || !row.Price || !date || (row.SellType && row.SellType !== ORDINARY_SALE)) return null
    return {
        id: String(row.Id),
        name: [row.Model, row.Badge].filter(Boolean).join(' '),
        year: Math.floor(date / 100),
        month: date % 100,
        mileage: row.Mileage ?? 0,
        fuel: row.FuelType ?? '',
        priceKrw: row.Price * 10_000,
    }
}

/** Dealers often list one car several times */
function withoutRepeats(cars: KoreanCar[]): KoreanCar[] {
    const seen = new Set<string>()
    return cars.filter(car => {
        const key = [car.name, car.year, car.month, car.mileage, car.priceKrw].join('|')
        return !seen.has(key) && seen.add(key)
    })
}

export interface Search {
    /** Encar's own names, in Korean */
    make: string
    model: string
    isKoreanMake: boolean
    /** Oldest first registration, such as 202403 */
    since: number
}

interface Limits {
    fromKrw: number
    toKrw: number
    maxKm: number
}

async function fetchCars({ make, model, isKoreanMake, since }: Search, limits?: Limits): Promise<KoreanCar[]> {
    if (!isPlainName(make) || !isPlainName(model)) throw new Error(`Unexpected car name: ${make} ${model}`)
    const inUnits = (krw: number) => Math.floor(krw / 10_000)
    const filters = [
        `Year.range(${since}..).`,
        limits && `Price.range(${inUnits(limits.fromKrw)}..${inUnits(limits.toKrw)}).`,
        limits && Number.isFinite(limits.maxKm) && `Mileage.range(..${Math.floor(limits.maxKm)}).`,
    ].filter(Boolean)
    const query = `(And.Hidden.N._.(C.CarType.${isKoreanMake ? 'Y' : 'N'}._.(C.Manufacturer.${inQuery(make)}._.ModelGroup.${inQuery(model)}.))_.${filters.join('_.')})`

    const known = cache.get(query)
    if (known && Date.now() - known.at < CACHE_MS) return known.cars

    const parameters = new URLSearchParams({ count: 'true', q: query, sr: `|${limits ? 'PriceAsc' : 'ModifiedDate'}|0|${RESULTS}` })
    const response = await fetch(`${SEARCH_URL}?${parameters}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!response.ok) throw new Error(`Encar answered ${response.status}`)
    const { SearchResults = [] } = (await response.json()) as { SearchResults?: SearchRow[] }
    const cars = withoutRepeats(SearchResults.map(toCar).filter(car => car !== null))
    cache.set(query, { at: Date.now(), cars })
    return cars
}

const byPrice = (a: KoreanCar, b: KoreanCar) => a.priceKrw - b.priceKrw

/**
 * Cars of one model, cheapest first. The newest listings show the usual price; anything far from it
 * is a damaged car, a deposit or a typing mistake. With limits, a second search covers all listings.
 */
export async function searchEncar(search: Search, limits?: Omit<Limits, 'fromKrw'>): Promise<{ usual: KoreanCar[]; matching: KoreanCar[] }> {
    const newest = (await fetchCars(search)).sort(byPrice)
    const middle = newest[Math.floor(newest.length / 2)]?.priceKrw ?? 0
    const usual = newest.filter(car => car.priceKrw >= middle * 0.65 && car.priceKrw <= middle * 2.5)
    if (!limits || !usual.length) return { usual, matching: usual }

    const fromKrw = middle * 0.65
    const toKrw = Math.min(limits.toKrw, middle * 2.5)
    if (toKrw < fromKrw) return { usual, matching: [] }
    return { usual, matching: (await fetchCars(search, { fromKrw, toKrw, maxKm: limits.maxKm })).sort(byPrice) }
}
