import { FileText, Upload } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { usePageMeta } from '../lib/hooks'
import { supabase } from '../lib/supabase'
import { fileProblem, safeExtension } from '../lib/uploads'

const DOCUMENT_TYPES = [
    { id: 'passport', ar: 'جواز السفر', fr: 'Passeport' },
    { id: 'id_card', ar: 'بطاقة التعريف (الوجهان)', fr: "Carte d'identité (recto et verso)" },
    { id: 'residence', ar: 'شهادة الإقامة', fr: 'Certificat de résidence' },
    { id: 'license', ar: 'رخصة السياقة', fr: 'Permis de conduire' },
    { id: 'other', ar: 'وثيقة أخرى', fr: 'Autre document' },
]

interface SentDocument {
    id: string
    name: string
    type: string
    status: 'uploading' | 'success' | 'error'
}

const UNKNOWN_REFERENCE = {
    ar: 'لا يوجد طلب بهذا الرقم. تأكد من رقم المرجع.',
    fr: 'Aucune commande avec cette référence. Vérifiez-la.',
}

export default function DocumentsUpload() {
    const { tx } = useLanguage()
    const [params] = useSearchParams()
    const [reference, setReference] = useState(params.get('ref') ?? '')
    const [documents, setDocuments] = useState<SentDocument[]>([])
    const [problem, setProblem] = useState<{ ar: string; fr: string } | null>(null)
    const isUploading = documents.some(document => document.status === 'uploading')
    const cleanReference = reference.trim().toUpperCase()
    usePageMeta(tx('إرسال الوثائق', 'Envoyer mes documents'))

    const send = async (type: string, event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        const refused = fileProblem(file)
        setProblem(refused)
        if (refused) return

        const id = crypto.randomUUID()
        const setStatus = (status: SentDocument['status']) =>
            setDocuments(previous => previous.map(document => (document.id === id ? { ...document, status } : document)))
        setDocuments(previous => [...previous, { id, name: file.name, type, status: 'uploading' }])

        try {
            const { data: exists, error: lookupError } = await supabase.rpc('order_reference_exists', { p_reference: cleanReference })
            if (lookupError) throw lookupError
            if (!exists) {
                setProblem(UNKNOWN_REFERENCE)
                setDocuments(previous => previous.filter(document => document.id !== id))
                return
            }

            // Private bucket: only staff can open these files, in the app
            const path = `orders/${cleanReference}/${type}-${Date.now()}.${safeExtension(file)}`
            const { error } = await supabase.storage.from('customer-uploads').upload(path, file)
            if (error) throw error

            const { error: recordError } = await supabase.from('documents').insert({
                reference_number: cleanReference,
                document_type: type,
                document_data: { file_name: file.name.slice(0, 200) },
                file_paths: [path],
                upload_status: 'received',
            })
            if (recordError) throw recordError
            setStatus('success')
        } catch (error) {
            console.error('Document not sent:', error)
            setStatus('error')
        }
    }

    const statusLabel = {
        uploading: tx('جاري الإرسال...', 'Envoi...'),
        success: tx('وصلتنا', 'Reçu'),
        error: tx('لم تُرسل، أعد المحاولة', 'Échec, réessayez'),
    }

    return (
        <>
            <PageHead tone="ice" title={tx('إرسال الوثائق', 'Envoyer mes documents')}>
                <p>{tx('نحتاجها للتخليص الجمركي. لا يفتحها إلا فريقنا.', 'Il nous les faut pour le dédouanement. Seule notre équipe peut les ouvrir.')}</p>
            </PageHead>
            <div className="container narrow lifted">
            <div className="order-form documents">
                <div className="form-group">
                    <label className="form-label" htmlFor="documents-reference">{tx('رقم مرجع الطلب', 'Référence de la commande')}</label>
                    <input id="documents-reference" className="form-input" dir="ltr" autoCapitalize="characters" autoComplete="off" placeholder="WA-2026-ABC123" value={reference} onChange={event => setReference(event.target.value)} />
                </div>
                {problem && <p className="form-failed" role="alert">{tx(problem.ar, problem.fr)}</p>}
                <ul className="document-types">
                    {DOCUMENT_TYPES.map(type => (
                        <li key={type.id}>
                            <div className="document-row">
                                <strong>{tx(type.ar, type.fr)}</strong>
                                <label className={`btn btn-outline btn-sm ${!cleanReference || isUploading ? 'is-disabled' : ''}`}>
                                    <Upload size={18} aria-hidden="true" /> {tx('اختر الملف', 'Choisir le fichier')}
                                    <span className="visually-hidden">: {tx(type.ar, type.fr)}</span>
                                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="visually-hidden" disabled={!cleanReference || isUploading} onChange={event => send(type.id, event)} />
                                </label>
                            </div>
                            <ul className="files" aria-live="polite">
                                {documents.filter(document => document.type === type.id).map(document => (
                                    <li key={document.id}><FileText size={18} aria-hidden="true" /> <bdi>{document.name}</bdi> <strong className={`is-${document.status}`}>{statusLabel[document.status]}</strong></li>
                                ))}
                            </ul>
                        </li>
                    ))}
                </ul>
                <p className="form-hint">{cleanReference ? tx('PDF أو JPG أو PNG، بحد أقصى 10MB للملف.', 'PDF, JPG ou PNG, 10 Mo maximum par fichier.') : tx('اكتب رقم المرجع أولاً.', "Indiquez d'abord la référence.")}</p>
            </div>
            </div>
        </>
    )
}
