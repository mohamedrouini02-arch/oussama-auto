import { SITE_URL } from '../src/lib/site.js'
import { readRows } from './_database.js'

const PAGES = ['/', '/inventory', '/cars', '/order', '/process', '/about', '/contact', '/privacy']

export async function GET(): Promise<Response> {
    try {
        const [stock, models] = await Promise.all([
            readRows<{ id: string }>('car_inventory?status=neq.sold&select=id'),
            readRows<{ slug: string }>('website_cars?is_active=eq.true&select=slug'),
        ])
        const paths = [
            ...PAGES,
            ...stock.map(car => `/inventory/${car.id}`),
            ...models.map(model => `/cars/${encodeURIComponent(model.slug)}`),
        ]
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => `<url><loc>${SITE_URL}${path}</loc></url>`).join('\n')}
</urlset>`
        return new Response(xml, {
            headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=3600' },
        })
    } catch (error) {
        console.error('Sitemap failed:', error)
        return new Response('Sitemap unavailable', { status: 503 })
    }
}
