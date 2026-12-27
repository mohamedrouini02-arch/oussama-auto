const KEY = 'visit-source'

const REFERRERS: [RegExp, string][] = [
    [/tiktok/, 'tiktok'],
    [/facebook|fb\.|messenger/, 'facebook'],
    [/instagram/, 'instagram'],
    [/google\./, 'google'],
    [/t\.me|telegram/, 'telegram'],
    [/whatsapp|wa\.me/, 'whatsapp'],
]

/** Remembers where this visit came from, so an order can say "website:tiktok". */
export function rememberVisitSource(): void {
    try {
        if (sessionStorage.getItem(KEY)) return
        const params = new URLSearchParams(window.location.search)
        const campaign = (params.get('utm_source') ?? '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30)
        const hints = `${document.referrer} ${navigator.userAgent}`.toLowerCase()
        const detected = REFERRERS.find(([pattern]) => pattern.test(hints))?.[1]
        sessionStorage.setItem(KEY, campaign || detected || 'direct')
    } catch {
        // Private browsing can block storage. The order is still saved, without its origin.
    }
}

export function orderSource(): string {
    try {
        const source = sessionStorage.getItem(KEY)
        return source && source !== 'direct' ? `website:${source}` : 'website'
    } catch {
        return 'website'
    }
}
