/**
 * WhatsApp, Facebook and Telegram don't run JavaScript when they build a link preview.
 * vercel.json sends them here, so a shared car shows its own photo, name and price.
 */
import { arabicPhrase, keepNumbers } from '../src/lib/bidi.js'
import { formatNumber, toMillions, yearRange } from '../src/lib/format.js'
import { SITE_URL } from '../src/lib/site.js'
import { STOCK_COLUMNS, stockName, toStockCar, type StockRow } from '../src/lib/stock.js'
import { readRows } from './_database.js'

interface Preview {
    path: string
    title: string
    description: string
    image: string
}

interface ModelRow {
    brand_ar: string
    model_ar: string
    year: number
    end_year: number | null
    price_min: number
    price_max: number
    image: string
}

const FALLBACK: Preview = {
    path: '/',
    title: 'أوسامة أوتو | استيراد السيارات الكورية والصينية إلى الجزائر',
    description: 'سيارات بصور وفيديوهات حقيقية وأسعار واضحة، ونتابع إجراءات الشحن والجمارك حتى ولايتك.',
    image: '/og.jpg',
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const SLUG = /^[\w-]+$/

async function stockPreview(id: string): Promise<Preview | null> {
    if (!UUID.test(id)) return null
    const [row] = await readRows<StockRow>(`car_inventory?id=eq.${id}&select=${STOCK_COLUMNS}`)
    if (!row) return null

    const car = toStockCar(row)
    const isSold = car.status === 'sold'
    const details = [
        isSold ? 'بيعت' : car.status === 'reserved' ? 'محجوزة' : 'متوفرة الآن',
        car.trim,
        car.mileage !== null && `${formatNumber(car.mileage)} كم`,
        !isSold && car.price !== null && `${formatNumber(car.price)} دج، الشحن مشمول والجمارك غير مشمولة`,
    ]
    const price = !isSold && car.price !== null ? ` | ${arabicPhrase(`${toMillions(car.price)} مليون سنتيم`)}` : ''
    return {
        path: `/inventory/${id}`,
        title: `${stockName(car)} ${car.year}${price}`,
        description: keepNumbers(details.filter(Boolean).join(' · ')),
        image: car.photos[0] ?? FALLBACK.image,
    }
}

async function modelPreview(slug: string): Promise<Preview | null> {
    if (!SLUG.test(slug)) return null
    const [model] = await readRows<ModelRow>(
        `website_cars?slug=eq.${slug}&is_active=eq.true&select=brand_ar,model_ar,year,end_year,price_min,price_max,image`,
    )
    if (!model) return null

    const lowest = Math.min(model.price_min, model.price_max)
    return {
        path: `/cars/${slug}`,
        title: keepNumbers(`${model.brand_ar} ${model.model_ar} ${yearRange(model.year, model.end_year ?? undefined)} | ابتداءً من ${toMillions(lowest)} مليون سنتيم`),
        description: `ابتداءً من ${formatNumber(lowest)} دج. الشحن إلى الجزائر مشمول، والجمارك غير مشمولة.`,
        image: model.image,
    }
}

const escapeHtml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** WhatsApp ignores heavy pictures, and phone photos weigh several megabytes. */
function previewImage(image: string): string {
    if (image === FALLBACK.image) return SITE_URL + image
    const source = image.startsWith('http') ? image : encodeURI(image.startsWith('/') ? image : `/${image}`)
    return `${SITE_URL}/_vercel/image?url=${encodeURIComponent(source)}&w=960&q=75`
}

function render({ path, title, description, image }: Preview): string {
    const url = SITE_URL + path
    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(url)}">
<meta property="og:site_name" content="Oussama Auto">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(url)}">
<meta property="og:image" content="${escapeHtml(previewImage(image))}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></body>
</html>`
}

export async function GET(request: Request): Promise<Response> {
    const { searchParams } = new URL(request.url, SITE_URL)
    const stockId = searchParams.get('stock')
    const slug = searchParams.get('model')

    let preview: Preview | null = null
    try {
        if (stockId) preview = await stockPreview(stockId)
        else if (slug) preview = await modelPreview(slug)
    } catch (error) {
        console.error('Preview failed:', error)
    }

    return new Response(render(preview ?? FALLBACK), {
        headers: {
            'content-type': 'text/html; charset=utf-8',
            'cache-control': preview ? 'public, s-maxage=600, stale-while-revalidate=3600' : 'no-store',
        },
    })
}
