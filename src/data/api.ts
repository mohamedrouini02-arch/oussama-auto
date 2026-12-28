import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { STOCK_COLUMNS, toStockCar, type StockCar, type StockRow } from '../lib/stock'
import type { CarData } from './cars'

export type { CarData }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toCarData(row: any): CarData {
    return {
        id: row.slug,
        brand: row.brand,
        brandAr: row.brand_ar,
        brandFr: row.brand_fr,
        model: row.model,
        modelAr: row.model_ar,
        modelFr: row.model_fr,
        year: row.year,
        endYear: row.end_year || undefined,
        description: row.description_ar,
        descriptionFr: row.description_fr,
        // The two limits are typed by hand and are sometimes swapped
        priceMin: Math.min(row.price_min, row.price_max),
        priceMax: Math.max(row.price_min, row.price_max),
        image: row.image,
        images: row.images || [],
        // The mark keeps "2.0L" and "4-سلندر" in reading order
        engine: row.engine?.replace(/ (?=\d)/g, ' \u200F'),
        engineFr: row.engine_fr,
        transmission: row.transmission,
        transmissionFr: row.transmission_fr,
        fuelType: row.fuel_type,
        fuelTypeFr: row.fuel_type_fr,
        seats: row.seats,
        features: row.features || [],
        featuresFr: row.features_fr || [],
        colors: row.colors || [],
        colorsFr: row.colors_fr || [],
        category: row.category,
        isPopular: row.is_popular,
        origin: row.origin,
        sortOrder: row.sort_order,
    }
}

/** Models we can import, managed from the app's website section */
async function loadModels(): Promise<CarData[]> {
    const { data, error } = await supabase
        .from('website_cars')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
    if (error) throw error
    return data.map(toCarData)
}

/** Actual cars, newest first */
async function loadStock(): Promise<StockCar[]> {
    const { data, error } = await supabase
        .from('car_inventory')
        .select(STOCK_COLUMNS)
        .order('created_at', { ascending: false })
    if (error) throw error
    return (data as unknown as StockRow[]).map(toStockCar)
}

type Content = Record<string, Record<string, string>>

/** Texts edited from the app, by section: hero, about, contact */
async function loadContent(): Promise<Content> {
    const { data, error } = await supabase.from('website_content').select('section,content')
    if (error) throw error
    return Object.fromEntries(data.map(row => [row.section, row.content as Record<string, string>]))
}

export interface Loadable<T> {
    data: T | null
    failed: boolean
    retry: () => void
}

/** Loads once and shares the result between pages. A failed load can be retried. */
function createResource<T>(load: () => Promise<T>) {
    let pending: Promise<T> | null = null
    let loaded: T | null = null

    const request = () => {
        pending ??= load().then(
            result => (loaded = result),
            error => {
                pending = null
                throw error
            },
        )
        return pending
    }

    return function useResource(): Loadable<T> {
        const [data, setData] = useState<T | null>(loaded)
        const [failed, setFailed] = useState(false)
        const [attempt, setAttempt] = useState(0)

        useEffect(() => {
            let active = true
            setFailed(false)
            request().then(
                result => active && setData(result),
                error => {
                    console.error('Loading failed:', error)
                    if (active) setFailed(true)
                },
            )
            return () => {
                active = false
            }
        }, [attempt])

        return { data, failed, retry: () => setAttempt(n => n + 1) }
    }
}

export const useModels = createResource(loadModels)
export const useStock = createResource(loadStock)
export const useContent = createResource(loadContent)
