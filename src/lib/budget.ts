export interface BudgetBand {
    id: string
    min: number
    max: number
    ar: string
    fr: string
    /** Text saved with the order. The management app already holds these exact values. */
    orderValue: string
}

/** Labels are in millions of centimes, limits in dinars. */
export const BUDGET_BANDS: BudgetBand[] = [
    { id: '200-300', min: 0, max: 3_000_000, ar: 'أقل من 300 مليون', fr: 'Moins de 300 millions', orderValue: '2,000,000 - 3,000,000 دج' },
    { id: '300-400', min: 3_000_000, max: 4_000_000, ar: 'من 300 إلى 400 مليون', fr: '300 – 400 millions', orderValue: '3,000,000 - 4,000,000 دج' },
    { id: '400-500', min: 4_000_000, max: 5_000_000, ar: 'من 400 إلى 500 مليون', fr: '400 – 500 millions', orderValue: '4,000,000 - 5,000,000 دج' },
    { id: '500-700', min: 5_000_000, max: 7_000_000, ar: 'من 500 إلى 700 مليون', fr: '500 – 700 millions', orderValue: '5,000,000 - 7,000,000 دج' },
    { id: '700', min: 7_000_000, max: Infinity, ar: 'أكثر من 700 مليون', fr: 'Plus de 700 millions', orderValue: '7,000,000 - 10,000,000 دج' },
]

export const findBand = (id: string | null) => BUDGET_BANDS.find(band => band.id === id)

export const inBand = (price: number | null, band: BudgetBand) =>
    price !== null && price >= band.min && price < band.max

export const bandForPrice = (price: number) => BUDGET_BANDS.find(band => inBand(price, band))
