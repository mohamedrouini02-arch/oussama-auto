/**
 * Builds a link that opens Encar's own search page in the visitor's browser.
 * Encar does not let our server read its listings, so nothing here contacts Encar: the visitor
 * looks there, then sends us a screenshot or the price of the car they like.
 */
export interface EncarSearch {
    /** Encar's own names, in Korean. Without a model the page shows every car of the brand. */
    make: string
    model: string
    isKoreanMake: boolean
    /** Oldest first registration, such as 202403 */
    since: number
    /** Largest asking price in won */
    toKrw: number
    maxKm: number
}

const SEARCH_PAGE = 'https://www.encar.com/dc/dc_carsearchlist.do'

const isPlainName = (value: string) => /^[가-힣A-Za-z0-9 -]{1,30}(\([가-힣A-Za-z0-9 ]{1,20}\))?$/.test(value)
/** Encar's query language marks a closing bracket inside a name as "_)" */
const inQuery = (name: string) => name.replace(')', '_)')

/** The address of the search, or null when a name is not one Encar could know. */
export function encarSearchLink({ make, model, isKoreanMake, since, toKrw, maxKm }: EncarSearch): string | null {
    if (!isPlainName(make) || (model && !isPlainName(model))) return null
    const origin = isKoreanMake ? 'Y' : 'N'
    const brand = model ? `(C.Manufacturer.${inQuery(make)}._.ModelGroup.${inQuery(model)}.)` : `Manufacturer.${inQuery(make)}.`
    const filters = [
        `(C.CarType.${origin}._.${brand})`,
        `Year.range(${since}..).`,
        Number.isFinite(toKrw) && `Price.range(..${Math.floor(toKrw / 10_000)}).`,
        Number.isFinite(maxKm) && `Mileage.range(..${Math.floor(maxKm)}).`,
    ].filter(Boolean)
    const state = {
        action: `(And.Hidden.N._.${filters.join('_.')})`,
        toggle: {},
        layer: '',
        sort: 'ModifiedDate',
        page: 1,
        limit: 20,
        searchKey: '',
        loginCheck: false,
    }
    return `${SEARCH_PAGE}?carType=${isKoreanMake ? 'kor' : 'for'}#!${encodeURIComponent(JSON.stringify(state))}`
}
