import { createClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './supabaseConfig'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// Reference number in format WA-YEAR-XXXXXX. The customer uses it to look the order up,
// so it must not be guessable. The 32 letters map evenly onto random bytes.
export function generateReferenceNumber(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(6))
    const code = Array.from(bytes, byte => REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length]).join('')
    return `WA-${new Date().getFullYear()}-${code}`
}

// Types for database tables
export interface Order {
    id?: string
    reference_number: string
    customer_name: string
    customer_phone: string
    customer_email?: string
    customer_wilaya: string
    car_brand: string
    car_model: string
    car_budget: string
    car_custom_budget?: string
    notes?: string
    source?: string
    status: string
    created_at?: string
}

export interface Car {
    id?: string
    brand: string
    model: string
    year: number
    description_ar: string
    description_fr?: string
    starting_price: number
    image_url: string
    engine: string
    transmission: string
    fuel_type: string
    seats: number
    features: string[]
    is_popular: boolean
    created_at?: string
}

export interface ShippingForm {
    id?: string
    order_id?: string
    customer_name: string
    customer_email: string
    customer_phone: string
    passport_number: string
    full_address: string
    postal_code: string
    zip_code: string
    vehicle_model: string
    vin_number: string
    photos: string[]
    status: string
    created_at?: string
}

export interface Contact {
    id?: string
    name: string
    email: string
    phone: string
    subject: string
    message: string
    created_at?: string
}

export interface OrderTracking {
    id?: string
    order_id: string
    status: string
    description?: string
    tracking_number?: string
    estimated_delivery?: string
    created_at?: string
}

export interface Document {
    id?: string
    order_id: string
    document_type: string
    file_url: string
    file_name: string
    uploaded_at?: string
}
