import Anthropic from '@anthropic-ai/sdk'
import { getVercelOidcToken } from '@vercel/oidc'
import { MAX_PHOTO, MAX_QUESTION, MAX_TURNS, type ChatEvent, type ChatTurn } from '../src/lib/chatEvents.js'
import { yearRange } from '../src/lib/format.js'
import { generateReferenceNumber } from '../src/lib/reference.js'
import { STOCK_COLUMNS, toStockCar, type StockRow } from '../src/lib/stock.js'
import { answer, type ChatContext, type ModelRange } from './_assistant.js'
import { callFunction, insertRow, readRows } from './_database.js'

export const config = { maxDuration: 60 }

/** Billed through the Vercel account, so there is no separate AI key to look after. */
const AI_GATEWAY = 'https://ai-gateway.vercel.sh'
/** The second model answers when the first one is unavailable */
const MODELS = [process.env.CHAT_MODEL || 'anthropic/claude-opus-5.6', 'anthropic/claude-sonnet-5.6']
const MAX_REPLY = 6000

interface ModelRow {
    slug: string
    brand: string
    model: string
    year: number
    end_year: number | null
    price_min: number
    price_max: number
}

interface Opening {
    allowed: boolean
    dzd_per_usdt?: string
    krw_per_usdt?: string
    korea_costs_krw?: string | null
}

/** Every JPEG starts with these bytes */
const isJpeg = (photo: unknown) => typeof photo === 'string' && photo.length <= MAX_PHOTO && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo)

function readTurns(body: unknown): ChatTurn[] | null {
    const turns = (body as { turns?: unknown } | null)?.turns
    if (!Array.isArray(turns) || !turns.length || turns.length > MAX_TURNS) return null
    const valid = turns.every(
        (turn, index) =>
            (turn?.role === 'user' || turn?.role === 'assistant') &&
            typeof turn.text === 'string' &&
            turn.text.trim() &&
            turn.text.length <= (turn.role === 'user' ? MAX_QUESTION : MAX_REPLY) &&
            (turn.photo === undefined || (index === turns.length - 1 && isJpeg(turn.photo))),
    )
    return valid && turns[0].role === 'user' && turns[turns.length - 1].role === 'user' ? turns : null
}

async function addressId(request: Request, token: string): Promise<string> {
    const address = request.headers.get('x-real-ip') ?? 'unknown'
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${token}:${address}`))
    return Buffer.from(hash).toString('hex').slice(0, 32)
}

async function loadCars(): Promise<Pick<ChatContext, 'stock' | 'models'>> {
    const [stock, models] = await Promise.all([
        readRows<StockRow>(`car_inventory?select=${STOCK_COLUMNS}&order=created_at.desc`),
        readRows<ModelRow>('website_cars?is_active=eq.true&select=slug,brand,model,year,end_year,price_min,price_max&order=sort_order'),
    ])
    return {
        stock: stock.map(toStockCar),
        models: models.map((row): ModelRange => ({
            slug: row.slug,
            name: `${row.brand} ${row.model}`,
            years: yearRange(row.year, row.end_year ?? undefined),
            min: Math.min(row.price_min, row.price_max),
            max: Math.max(row.price_min, row.price_max),
        })),
    }
}

const saveRequest: ChatContext['saveRequest'] = async request => {
    const reference = generateReferenceNumber()
    const [brand, ...model] = request.car.split(' ')
    await insertRow('orders', {
        reference_number: reference,
        customer_name: request.name,
        customer_phone: request.phone,
        customer_wilaya: request.wilaya,
        car_brand: brand,
        car_model: model.join(' '),
        car_budget: request.budget,
        notes: request.notes || null,
        source: 'website:chat',
        status: 'pending',
    })
    return { ...request, reference }
}

const refuse = (reason: 'busy' | 'failed', status: number) => Response.json({ type: 'error', reason } satisfies ChatEvent, { status })

export async function POST(request: Request): Promise<Response> {
    const turns = readTurns(await request.json().catch(() => null))
    if (!turns) return refuse('failed', 400)

    let client: Anthropic
    let context: Omit<ChatContext, 'send'>
    try {
        const token = process.env.CHAT_DB_TOKEN
        if (!token) throw new Error('CHAT_DB_TOKEN is not set')
        const opening = await callFunction<Opening>('chat_open', { p_token: token, p_address: await addressId(request, token) })
        if (!opening.allowed) return refuse('busy', 429)
        client = new Anthropic({ baseURL: AI_GATEWAY, apiKey: process.env.AI_GATEWAY_API_KEY || (await getVercelOidcToken()), timeout: 45_000, maxRetries: 1 })
        context = {
            ...(await loadCars()),
            rates: {
                dzdPerUsdt: Number(opening.dzd_per_usdt) || 0,
                krwPerUsdt: Number(opening.krw_per_usdt) || 0,
                koreaCostsKrw: opening.korea_costs_krw ? Number(opening.korea_costs_krw) : null,
            },
            saveRequest,
            today: new Date(),
        }
    } catch (error) {
        console.error('Chat could not start:', error)
        return refuse('failed', 503)
    }

    const encoder = new TextEncoder()
    const body = new ReadableStream<Uint8Array>({
        async start(controller) {
            let open = true
            const send = (event: ChatEvent) => {
                if (!open) return
                try {
                    controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
                } catch {
                    open = false // The visitor closed the page
                }
            }
            try {
                await answer(client, MODELS, turns, { ...context, send })
            } catch (error) {
                console.error('Chat answer failed:', error)
                send({ type: 'error', reason: 'failed' })
            }
            if (open) controller.close()
        },
    })
    return new Response(body, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' } })
}
