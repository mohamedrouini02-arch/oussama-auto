import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../src/lib/supabaseConfig.js'

/** Reads public rows with the same key and access rules as the website. */
export async function readRows<T>(query: string): Promise<T[]> {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, {
        headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    })
    if (!response.ok) throw new Error(`Database answered ${response.status}`)
    return (await response.json()) as T[]
}

async function post(path: string, body: unknown, prefer?: string): Promise<Response> {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        method: 'POST',
        headers: {
            apikey: SUPABASE_ANON_KEY,
            authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'content-type': 'application/json',
            ...(prefer && { prefer }),
        },
        body: JSON.stringify(body),
    })
    if (!response.ok) throw new Error(`Database answered ${response.status}: ${await response.text()}`)
    return response
}

export async function callFunction<T>(name: string, parameters: Record<string, unknown>): Promise<T> {
    return (await (await post(`rpc/${name}`, parameters)).json()) as T
}

export async function insertRow(table: string, row: Record<string, unknown>): Promise<void> {
    await post(table, row, 'return=minimal')
}
