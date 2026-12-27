import emailjs from '@emailjs/browser'
import { CheckCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { useModels, type CarData } from '../data/api'
import { wilayas } from '../data/wilayas'
import { bandForPrice, BUDGET_BANDS } from '../lib/budget'
import { formatNumber, normalizePhone } from '../lib/format'
import { bringIntoView, useContact } from '../lib/hooks'
import { SITE_URL, whatsappLink } from '../lib/site'
import { orderSource } from '../lib/source'
import { stockName, type StockCar } from '../lib/stock'
import { generateReferenceNumber, supabase } from '../lib/supabase'

const EMAILJS_SERVICE_ID = 'service_d87hn7i'
const EMAILJS_TEMPLATE_ID = 'template_iftksee'
const EMAILJS_PUBLIC_KEY = 'v00jNbJkzIBI1HQyE'

/** Values already used by earlier orders, so the app keeps grouping them together */
const OTHER_CAR = { brand: 'أخرى', model: 'حدد الموديل في الملاحظات' }
const OTHER = 'other'

const withoutBrackets = (text: string) => text.replace(/\s*\(.*?\)/g, '').trim()

/** Saved as "سيلتوس (Seltos)", as in earlier orders */
function modelLabel(car: CarData): string {
    const arabic = withoutBrackets(car.modelAr)
    const latin = withoutBrackets(car.model)
    return arabic === latin ? latin : `${arabic} (${latin})`
}

interface OrderFormProps {
    /** Slug of the model to preselect */
    modelId?: string
    /** Set when the customer asks for one specific car in stock */
    stockCar?: StockCar
}

const EMPTY = { name: '', phone: '', email: '', wilaya: '', budget: '', notes: '' }

export default function OrderForm({ modelId, stockCar }: OrderFormProps) {
    const { tx } = useLanguage()
    const { whatsapp } = useContact()
    const models = useModels().data
    const [form, setForm] = useState(EMPTY)
    const [chosenModel, setChosenModel] = useState(modelId ?? '')
    const [phoneInvalid, setPhoneInvalid] = useState(false)
    const [status, setStatus] = useState<'editing' | 'sending' | 'failed'>('editing')
    const [reference, setReference] = useState('')

    const modelsByBrand = useMemo(() => {
        const groups = new Map<string, CarData[]>()
        for (const car of models ?? []) groups.set(car.brand, [...(groups.get(car.brand) ?? []), car])
        return [...groups.values()]
    }, [models])

    const update = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = event.target
        setForm(previous => ({ ...previous, [name]: value }))
        if (name === 'phone') setPhoneInvalid(false)
    }

    const describeCar = () => {
        if (stockCar) return { brand: stockCar.brand, model: stockCar.model }
        const model = models?.find(car => car.id === chosenModel)
        return model ? { brand: model.brandAr, model: modelLabel(model) } : OTHER_CAR
    }

    const describeNotes = () => {
        const stockNote = stockCar && [
            `سيارة من المخزون: ${stockName(stockCar)} ${stockCar.trim} ${stockCar.year}`,
            stockCar.price && `السعر المعروض: ${formatNumber(stockCar.price)} دج`,
            `${SITE_URL}/inventory/${stockCar.id}`,
        ].filter(Boolean).join('\n')
        return [stockNote, form.notes.trim()].filter(Boolean).join('\n\n')
    }

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const phone = normalizePhone(form.phone)
        if (!phone) {
            setPhoneInvalid(true)
            event.currentTarget.querySelector<HTMLInputElement>('[name="phone"]')?.focus()
            return
        }

        setStatus('sending')
        const newReference = generateReferenceNumber()
        const car = describeCar()
        const notes = describeNotes()
        const budget = stockCar?.price ? (bandForPrice(stockCar.price)?.orderValue ?? '') : form.budget

        const { error } = await supabase.from('orders').insert({
            reference_number: newReference,
            customer_name: form.name.trim(),
            customer_phone: phone,
            customer_email: form.email.trim() || null,
            customer_wilaya: form.wilaya,
            car_brand: car.brand,
            car_model: car.model,
            car_budget: budget,
            notes: notes || null,
            source: orderSource(),
            status: 'pending',
        })

        if (error) {
            console.error('Order not saved:', error)
            setStatus('failed')
            return
        }

        setReference(newReference)
        setStatus('editing')
        setForm(EMPTY)

        // The order is saved at this point. The email only alerts the team.
        emailjs
            .send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                {
                    reference: newReference,
                    from_name: form.name.trim(),
                    phone,
                    customer_email: form.email.trim() || 'غير محدد',
                    wilaya: form.wilaya,
                    car_brand: car.brand,
                    car_model: car.model,
                    budget: budget || 'غير محددة',
                    notes: notes || 'لا توجد ملاحظات',
                },
                EMAILJS_PUBLIC_KEY,
            )
            .catch(emailError => console.error('Email notification failed:', emailError))
    }

    if (reference) {
        const message = tx(`السلام عليكم، أرسلت طلباً على الموقع. رقم المرجع: ${reference}`, `Bonjour, j'ai envoyé une demande sur le site. Référence : ${reference}`)
        return (
            <div className="order-done" ref={bringIntoView} role="status">
                <CheckCircle size={40} aria-hidden="true" />
                <h3>{tx('وصلنا طلبك', 'Nous avons reçu votre demande')}</h3>
                <p>{tx('سنتصل بك خلال 24 ساعة. احتفظ برقم المرجع لتتبع طلبك:', 'Nous vous appelons sous 24 h. Gardez cette référence pour suivre votre commande :')}</p>
                <p className="order-reference"><bdi dir="ltr">{reference}</bdi></p>
                <div className="actions">
                    <a className="btn btn-whatsapp" href={whatsappLink(whatsapp, message)} target="_blank" rel="noopener noreferrer">{tx('أكمل على واتساب', 'Continuer sur WhatsApp')}</a>
                    <Link className="btn btn-outline" to={`/tracking?ref=${reference}`}>{tx('تتبع طلبك', 'Suivre ma commande')}</Link>
                </div>
                <button type="button" className="link-button" onClick={() => setReference('')}>{tx('إرسال طلب آخر', 'Envoyer une autre demande')}</button>
            </div>
        )
    }

    return (
        <form className="order-form" onSubmit={submit}>
            <div className="form-group">
                <label className="form-label" htmlFor="order-name">{tx('الاسم الكامل', 'Nom complet')}</label>
                <input id="order-name" name="name" className="form-input" autoComplete="name" value={form.name} onChange={update} required pattern=".*\S.*" maxLength={120} />
            </div>
            <div className="form-group">
                <label className="form-label" htmlFor="order-phone">{tx('رقم الهاتف', 'Téléphone')}</label>
                <input id="order-phone" name="phone" type="tel" dir="ltr" className="form-input" autoComplete="tel" placeholder="0555 12 34 56" value={form.phone} onChange={update} required aria-invalid={phoneInvalid} aria-describedby={phoneInvalid ? 'order-phone-error' : undefined} />
                {phoneInvalid && (
                    <p className="form-error-message" id="order-phone-error">
                        {tx('اكتب رقماً جزائرياً من 10 أرقام، أو رقماً دولياً يبدأ بـ +', 'Entrez un numéro algérien à 10 chiffres, ou un numéro international avec +')}
                    </p>
                )}
            </div>
            <div className="form-group">
                <label className="form-label" htmlFor="order-wilaya">{tx('الولاية', 'Wilaya')}</label>
                <select id="order-wilaya" name="wilaya" className="form-select" value={form.wilaya} onChange={update} required>
                    <option value="">{tx('اختر الولاية', 'Choisissez la wilaya')}</option>
                    {wilayas.map(wilaya => <option key={wilaya.code} value={wilaya.name}>{wilaya.code} - {tx(wilaya.name, wilaya.nameFr)}</option>)}
                </select>
            </div>
            {!stockCar && (
                <>
                    <div className="form-group">
                        <label className="form-label" htmlFor="order-model">{tx('السيارة', 'Voiture')}</label>
                        <select id="order-model" className="form-select" value={chosenModel} onChange={event => setChosenModel(event.target.value)} required>
                            <option value="">{tx('اختر السيارة', 'Choisissez la voiture')}</option>
                            {modelsByBrand.map(cars => (
                                <optgroup key={cars[0].brand} label={tx(cars[0].brandAr, cars[0].brandFr)}>
                                    {cars.map(car => <option key={car.id} value={car.id}>{tx(modelLabel(car), car.modelFr)}</option>)}
                                </optgroup>
                            ))}
                            <option value={OTHER}>{tx('سيارة أخرى، أو لم أقرر بعد', 'Une autre voiture, ou pas encore décidé')}</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label" htmlFor="order-budget">{tx('الميزانية (بالسنتيم)', 'Budget (en centimes)')}</label>
                        <select id="order-budget" name="budget" className="form-select" value={form.budget} onChange={update} required>
                            <option value="">{tx('اختر الميزانية', 'Choisissez le budget')}</option>
                            {BUDGET_BANDS.map(band => <option key={band.id} value={band.orderValue}>{tx(band.ar, band.fr)}</option>)}
                        </select>
                    </div>
                </>
            )}
            <div className="form-group">
                <label className="form-label" htmlFor="order-email">{tx('البريد الإلكتروني', 'Email')} <span>{tx('(اختياري)', '(facultatif)')}</span></label>
                <input id="order-email" name="email" type="email" dir="ltr" className="form-input" autoComplete="email" value={form.email} onChange={update} />
            </div>
            <div className="form-group form-wide">
                <label className="form-label" htmlFor="order-notes">{tx('ملاحظات', 'Remarques')} <span>{tx('(اختياري)', '(facultatif)')}</span></label>
                <textarea id="order-notes" name="notes" className="form-textarea" rows={3} maxLength={2000} value={form.notes} onChange={update} placeholder={tx('السنة، اللون، الفئة، أو أي سؤال', 'Année, couleur, finition, ou toute question')} />
            </div>
            <div className="form-wide">
                {status === 'failed' && (
                    <p className="form-failed" role="alert">
                        {tx('لم يُرسل الطلب. تحقق من اتصالك وأعد المحاولة، أو ', "La demande n'est pas partie. Vérifiez votre connexion et réessayez, ou ")}
                        <a href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer">{tx('راسلنا على واتساب', 'écrivez-nous sur WhatsApp')}</a>.
                    </p>
                )}
                <button type="submit" className="btn btn-primary btn-lg w-full" disabled={status === 'sending'}>
                    {status === 'sending' ? tx('جاري الإرسال...', 'Envoi en cours...') : tx('إرسال الطلب', 'Envoyer la demande')}
                </button>
            </div>
        </form>
    )
}
