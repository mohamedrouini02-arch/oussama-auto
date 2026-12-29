/** What the server sends to the chat window, one JSON object per line. */
export type ChatEvent =
    | { type: 'text'; text: string }
    | ({ type: 'quote' } & Quote)
    | { type: 'request'; request: SavedRequest }
    | { type: 'error'; reason: 'busy' | 'failed' }

export interface Quote {
    car: string
    /** Shipping included, customs excluded */
    dinars: number
    /** Estimated customs in dinars, when we have a figure for this model */
    customs: { min: number; max: number } | null
    /** Known when the car comes from a listing in Korea */
    mileage: number | null
    /** Listing number in Korea, so the team can find the car again */
    listing: string | null
}

export interface SavedRequest {
    reference: string
    name: string
    phone: string
    wilaya: string
    car: string
    budget: string
    notes: string
}

export interface ChatTurn {
    role: 'user' | 'assistant'
    text: string
}

export const MAX_QUESTION = 1000
export const MAX_TURNS = 24
