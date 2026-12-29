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
const isPlainName = (value: string) => /^[가-힣A-Za-z0-9 -]{1,30}$/.test(value)

function toCar(row: SearchRow): KoreanCar | null {
    const date = Math.round(row.Year ?? 0)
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

/** Newest listings of a model registered since a month such as 202403. Names are Encar's own, in Korean. */
export async function searchEncar(make: string, model: string, isKoreanMake: boolean, since: number): Promise<KoreanCar[]> {
    if (!isPlainName(make) || !isPlainName(model)) throw new Error('Unexpected car name')
    const query = `(And.Hidden.N._.(C.CarType.${isKoreanMake ? 'Y' : 'N'}._.(C.Manufacturer.${make}._.ModelGroup.${model}.))_.Year.range(${since}..).)`

    const known = cache.get(query)
    if (known && Date.now() - known.at < CACHE_MS) return known.cars

    const parameters = new URLSearchParams({ count: 'true', q: query, sr: `|ModifiedDate|0|${RESULTS}` })
    const response = await fetch(`${SEARCH_URL}?${parameters}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!response.ok) throw new Error(`Encar answered ${response.status}`)
    const { SearchResults = [] } = (await response.json()) as { SearchResults?: SearchRow[] }
    const cars = SearchResults.map(toCar).filter(car => car !== null)
    cache.set(query, { at: Date.now(), cars })
    return cars
}

/** Drops listings far below the others: damaged cars, deposits and typing mistakes. Cheapest first. */
export function withoutOddPrices(cars: KoreanCar[]): KoreanCar[] {
    const sorted = [...cars].sort((a, b) => a.priceKrw - b.priceKrw)
    const middle = sorted[Math.floor(sorted.length / 2)]?.priceKrw ?? 0
    return sorted.filter(car => car.priceKrw >= middle * 0.6)
}
