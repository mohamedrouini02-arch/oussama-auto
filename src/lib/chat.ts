import { MAX_TURNS, type ChatEvent, type ChatTurn, type Quote, type SavedRequest, type SearchLink } from './chatEvents'
import { toMillions } from './format'

export interface ChatMessage extends ChatTurn {
    quotes: Quote[]
    searches?: SearchLink[]
    /** Small copy of the picture sent with a question */
    thumbnail?: string
    /** Language of the site when the question was sent */
    language?: 'ar' | 'fr'
    request?: SavedRequest
}

const KEY = 'chat'

export function loadChat(): ChatMessage[] {
    try {
        return JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
    } catch {
        return []
    }
}

export function saveChat(messages: ChatMessage[]): void {
    try {
        sessionStorage.setItem(KEY, JSON.stringify(messages))
    } catch {
        // Private browsing can block storage. The chat still works until the page is closed.
    }
}

const cardNote = ({ car, dinars, mileage, listing }: Quote) =>
    `[Card: ${car}, ${toMillions(dinars)} million centimes${mileage === null ? '' : `, ${mileage} km`}${listing ? `, Encar number ${listing}` : ''}]`

/** What the assistant is told about the cards, buttons and pictures of a message. */
const notesOf = ({ quotes, searches = [], thumbnail, language }: ChatMessage) => [
    ...quotes.map(cardNote),
    ...searches.map(({ car }) => `[Button: Encar search for ${car}]`),
    ...(thumbnail ? [`[Picture sent by the visitor, who reads this site in ${language === 'fr' ? 'French' : 'Arabic'}]`] : []),
]

/** The latest turns, starting with a question. */
function toTurns(messages: ChatMessage[]): ChatTurn[] {
    const recent = messages.slice(-(MAX_TURNS - 1))
    const start = recent.findIndex(message => message.role === 'user')
    return recent.slice(start).map(message => ({ role: message.role, text: [...notesOf(message), message.text].join('\n').trim() }))
}

export class ChatError extends Error {
    constructor(readonly reason: 'busy' | 'failed') {
        super(reason)
    }
}

/** The full picture goes out once, with the question it belongs to. */
export async function ask(messages: ChatMessage[], photo: string | undefined, onEvent: (event: ChatEvent) => void, signal: AbortSignal): Promise<void> {
    const turns = toTurns(messages)
    if (photo) turns[turns.length - 1].photo = photo
    const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ turns }),
        signal,
    })
    if (!response.ok || !response.body) throw new ChatError(response.status === 429 ? 'busy' : 'failed')

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
    let rest = ''
    for (;;) {
        const { done, value } = await reader.read()
        const lines = (rest + (value ?? '')).split('\n')
        rest = lines.pop() ?? ''
        for (const line of lines) {
            const event = JSON.parse(line) as ChatEvent
            if (event.type === 'error') throw new ChatError(event.reason)
            onEvent(event)
        }
        if (done) return
    }
}
