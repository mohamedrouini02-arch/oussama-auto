import emailjs from '@emailjs/browser'

const EMAILJS_SERVICE_ID = 'service_d87hn7i'
const EMAILJS_TEMPLATE_ID = 'template_iftksee'
const EMAILJS_PUBLIC_KEY = 'v00jNbJkzIBI1HQyE'

export interface RequestAlert {
    reference: string
    name: string
    phone: string
    email?: string
    wilaya: string
    brand: string
    model: string
    budget: string
    notes: string
}

/** The request is already saved when this runs. The email only alerts the team. */
export function notifyTeam(request: RequestAlert): void {
    emailjs
        .send(
            EMAILJS_SERVICE_ID,
            EMAILJS_TEMPLATE_ID,
            {
                reference: request.reference,
                from_name: request.name,
                phone: request.phone,
                customer_email: request.email || 'غير محدد',
                wilaya: request.wilaya,
                car_brand: request.brand,
                car_model: request.model,
                budget: request.budget || 'غير محددة',
                notes: request.notes || 'لا توجد ملاحظات',
            },
            EMAILJS_PUBLIC_KEY,
        )
        .catch(error => console.error('Email notification failed:', error))
}
