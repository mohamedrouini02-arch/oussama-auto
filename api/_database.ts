import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../src/lib/supabaseConfig.js'

/** Reads public rows with the same key and access rules as the website. */
export async function readRows<T>(query: string): Promise<T[]> {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, {
        headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    })
    if (!response.ok) throw new Error(`Database answered ${response.status}`)
    return (await response.json()) as T[]
}
