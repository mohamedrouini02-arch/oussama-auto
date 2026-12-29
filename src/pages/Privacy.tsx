import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { useContact, usePageMeta } from '../lib/hooks'
import { whatsappLink } from '../lib/site'

export default function Privacy() {
    const { tx } = useLanguage()
    const { email, whatsapp } = useContact()
    const title = tx('بياناتك الشخصية', 'Vos données personnelles')
    usePageMeta(title)
    return (
        <>
        <PageHead tone="ice" title={title} />
        <div className="container section prose">
            <h2>{tx('ما نطلبه منك', 'Ce que nous vous demandons')}</h2>
            <p>{tx('عند الطلب: اسمك ورقم هاتفك وولايتك والسيارة التي تريدها، وبريدك الإلكتروني إن أردت. عند الشحن: عنوانك ورقم جواز سفرك ووثائق الاستيراد.', "Pour une demande : votre nom, votre téléphone, votre wilaya et la voiture souhaitée, ainsi que votre email si vous le voulez. Pour l'expédition : votre adresse, votre numéro de passeport et les documents d'importation.")}</p>
            <h2>{tx('المساعد الآلي', "L'assistant automatique")}</h2>
            <p>{tx('ما تكتبه في محادثة الأسعار يعالجه برنامج ذكاء اصطناعي خارجي للرد عليك. لا نحفظ المحادثة عندنا. نحفظ اسمك ورقمك وطلبك فقط إذا طلبت أن نتصل بك.', "Ce que vous écrivez dans la discussion des prix est traité par un service d'intelligence artificielle externe pour vous répondre. Nous ne gardons pas la discussion. Nous gardons votre nom, votre numéro et votre demande seulement si vous demandez à être rappelé.")}</p>
            <h2>{tx('لماذا', 'Pourquoi')}</h2>
            <p>{tx('للاتصال بك وإعداد عرض السعر وإتمام الشراء والشحن والجمارك والتوصيل. ونسجل أيضاً من أين وصلت إلى الموقع، مثل تيك توك أو فيسبوك.', "Pour vous appeler, préparer le devis et réaliser l'achat, l'expédition, le dédouanement et la livraison. Nous notons aussi par où vous êtes arrivé sur le site, par exemple TikTok ou Facebook.")}</p>
            <h2>{tx('الاطلاع عليها أو حذفها', 'Les consulter ou les supprimer')}</h2>
            <p>
                {tx('راسلنا على', 'Écrivez-nous à')} <a href={`mailto:${email}`}><bdi dir="ltr">{email}</bdi></a> {tx('أو', 'ou sur')} <a href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer">{tx('واتساب', 'WhatsApp')}</a>.
            </p>
        </div>
        </>
    )
}
