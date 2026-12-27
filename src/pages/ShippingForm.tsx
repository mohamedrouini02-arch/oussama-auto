import { FileText, Printer, Upload } from 'lucide-react'
import { useState } from 'react'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { bringIntoView, usePageMeta } from '../lib/hooks'
import { supabase } from '../lib/supabase'
import { fileProblem, safeExtension } from '../lib/uploads'

const EMPTY = {
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    passportNumber: '',
    fullAddress: '',
    postalCode: '',
    vehicleModel: '',
    vinNumber: '',
}

type FieldName = keyof typeof EMPTY

export default function ShippingForm() {
    const { tx } = useLanguage()
    const [form, setForm] = useState(EMPTY)
    const [photos, setPhotos] = useState<File[]>([])
    const [photoError, setPhotoError] = useState('')
    const [status, setStatus] = useState<'editing' | 'sending' | 'failed' | 'sent'>('editing')
    usePageMeta(tx('معلومات الشحن', "Formulaire d'expédition"))

    const labels: Record<FieldName, string> = {
        customerName: tx('الاسم الكامل كما في جواز السفر', 'Nom complet, comme sur le passeport'),
        customerEmail: tx('البريد الإلكتروني', 'Email'),
        customerPhone: tx('رقم الهاتف', 'Téléphone'),
        passportNumber: tx('رقم جواز السفر', 'Numéro de passeport'),
        fullAddress: tx('العنوان الكامل', 'Adresse complète'),
        postalCode: tx('الرمز البريدي', 'Code postal'),
        vehicleModel: tx('موديل السيارة', 'Modèle de la voiture'),
        vinNumber: tx('رقم الهيكل (VIN)', 'Numéro de châssis (VIN)'),
    }

    const update = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = event.target
        setForm(previous => ({ ...previous, [name]: value }))
    }

    const choosePhotos = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selected = Array.from(event.target.files ?? [])
        const problem = selected.map(fileProblem).find(Boolean)
        setPhotoError(problem ? tx(problem.ar, problem.fr) : '')
        if (problem) event.target.value = ''
        else setPhotos(selected)
    }

    const submit = async (event: React.FormEvent) => {
        event.preventDefault()
        setStatus('sending')
        try {
            // Photos go to a private bucket; only staff can open them in the app
            const photoUrls: string[] = []
            for (const photo of photos) {
                const path = `shipping/${crypto.randomUUID()}.${safeExtension(photo)}`
                const { error: uploadError } = await supabase.storage.from('customer-uploads').upload(path, photo)
                if (uploadError) throw uploadError
                photoUrls.push(supabase.storage.from('customer-uploads').getPublicUrl(path).data.publicUrl)
            }

            const { error } = await supabase.from('shipping_forms').insert({
                name: form.customerName.trim(),
                email: form.customerEmail.trim(),
                phone: form.customerPhone.trim(),
                passport_number: form.passportNumber.trim(),
                address: form.fullAddress.trim(),
                code_postal: form.postalCode.trim(),
                zip_number: form.postalCode.trim(),
                vehicle_model: form.vehicleModel.trim(),
                vin_number: form.vinNumber.trim(),
                vehicle_photos_urls: photoUrls.length > 0 ? photoUrls.join(',') : null,
                status: 'pending',
            })
            if (error) throw error
            setStatus('sent')
        } catch (error) {
            console.error('Shipping form not saved:', error)
            setStatus('failed')
        }
    }

    const startAgain = () => {
        setForm(EMPTY)
        setPhotos([])
        setStatus('editing')
    }

    const field = (name: FieldName, input: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
        <div className="form-group">
            <label className="form-label" htmlFor={`shipping-${name}`}>{labels[name]}</label>
            <input id={`shipping-${name}`} name={name} className="form-input" value={form[name]} onChange={update} required {...input} />
        </div>
    )

    if (status === 'sent') {
        return (
            <div className="container section narrow">
                <section className="panel" ref={bringIntoView} role="status">
                    <h1>{tx('وصلتنا معلومات الشحن', "Informations d'expédition reçues")}</h1>
                    <p className="page-lead no-print">{tx('سنراجعها ونتصل بك. يمكنك طباعة نسخة أو حفظها PDF.', 'Nous les vérifions et vous appelons. Vous pouvez en imprimer une copie ou la garder en PDF.')}</p>
                    <dl className="specs">
                        {(Object.keys(EMPTY) as FieldName[]).filter(name => form[name].trim()).map(name => (
                            <div key={name}><dt>{labels[name]}</dt><dd><bdi>{form[name]}</bdi></dd></div>
                        ))}
                    </dl>
                    <div className="actions no-print">
                        <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={20} aria-hidden="true" /> {tx('طباعة أو حفظ PDF', 'Imprimer ou garder en PDF')}</button>
                        <button type="button" className="btn btn-outline" onClick={startAgain}>{tx('نموذج لسيارة أخرى', 'Formulaire pour une autre voiture')}</button>
                    </div>
                </section>
            </div>
        )
    }

    return (
        <>
            <PageHead tone="sea" title={tx('معلومات الشحن', "Formulaire d'expédition")}>
                <p>{tx('بعد شراء السيارة، نحتاج هذه المعلومات لشحنها باسمك.', "Une fois la voiture achetée, il nous faut ces informations pour l'expédier à votre nom.")}</p>
            </PageHead>
            <div className="container narrow lifted">
            <form className="order-form" onSubmit={submit}>
                <h2 className="form-wide">{tx('معلوماتك', 'Vous')}</h2>
                {field('customerName', { autoComplete: 'name' })}
                {field('customerPhone', { type: 'tel', dir: 'ltr', autoComplete: 'tel' })}
                {field('customerEmail', { type: 'email', dir: 'ltr', autoComplete: 'email' })}
                {field('passportNumber', { dir: 'ltr', autoComplete: 'off' })}
                <div className="form-group form-wide">
                    <label className="form-label" htmlFor="shipping-fullAddress">{labels.fullAddress}</label>
                    <textarea id="shipping-fullAddress" name="fullAddress" className="form-textarea" rows={3} autoComplete="street-address" value={form.fullAddress} onChange={update} required />
                </div>
                {field('postalCode', { dir: 'ltr', inputMode: 'numeric', autoComplete: 'postal-code', required: false })}

                <h2 className="form-wide">{tx('السيارة', 'La voiture')}</h2>
                {field('vehicleModel')}
                {field('vinNumber', { dir: 'ltr', autoCapitalize: 'characters', autoComplete: 'off' })}
                <div className="form-wide">
                    <label className="upload-area">
                        <Upload size={28} aria-hidden="true" />
                        <strong>{tx('أضف صور السيارة', 'Ajouter des photos de la voiture')}</strong>
                        <span>{tx('اختياري، 10MB كحد أقصى للصورة', 'Facultatif, 10 Mo maximum par photo')}</span>
                        <input type="file" accept="image/*" multiple onChange={choosePhotos} className="visually-hidden" />
                    </label>
                    {photoError && <p className="form-failed" role="alert">{photoError}</p>}
                    <ul className="files">
                        {photos.map(photo => <li key={photo.name}><FileText size={18} aria-hidden="true" /> <bdi>{photo.name}</bdi></li>)}
                    </ul>
                </div>
                <div className="form-wide">
                    {status === 'failed' && <p className="form-failed" role="alert">{tx('لم يُرسل النموذج. تحقق من اتصالك وأعد المحاولة.', "Le formulaire n'est pas parti. Vérifiez votre connexion et réessayez.")}</p>}
                    <button type="submit" className="btn btn-primary btn-lg w-full" disabled={status === 'sending'}>{status === 'sending' ? tx('جاري الإرسال...', 'Envoi en cours...') : tx('إرسال المعلومات', 'Envoyer les informations')}</button>
                </div>
            </form>
            </div>
        </>
    )
}
