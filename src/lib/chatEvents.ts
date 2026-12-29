/** What the server sends to the chat window, one JSON object per line. */
export type ChatEvent =
    | { type: 'text'; text: string }
    | { type: 'quote'; car: string; dinars: number }
    | { type: 'request'; request: SavedRequest }
    | { type: 'error'; reason: 'busy' | 'failed' }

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
