import { Link } from 'react-router-dom'
import Voyage from '../components/Voyage'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { useContact, usePageMeta } from '../lib/hooks'
import { whatsappLink } from '../lib/site'

const STEPS = [1, 2, 3, 4, 5]
const PAYMENTS = ['bank', 'ccp', 'cash']
const DOCUMENTS = ['id', 'passport', 'residence', 'license', 'birth']
const QUESTIONS = [1, 2, 3, 4, 5]

export default function Process() {
    const { t, tx } = useLanguage()
    const { whatsapp } = useContact()
    usePageMeta(t('processPage.hero.title'), tx('مراحل استيراد سيارة من كوريا أو الصين إلى الجزائر، المدة، الدفع والوثائق المطلوبة.', 'Les étapes pour importer une voiture de Corée ou de Chine en Algérie : délais, paiement et documents.'))

    return (
        <>
            <PageHead tone="orange" title={t('processPage.hero.title')} car={{ src: '/models-cut/hyundai-santafe.webp', width: 1280, height: 683 }} />
            <Voyage />
            <section className="container section">
                <ol className="steps">
                    {STEPS.map(step => (
                        <li key={step} style={{ '--step': step } as React.CSSProperties}>
                            <b className="steps-number" aria-hidden="true">{step}</b>
                            <div>
                                <h2>{t(`processPage.step${step}.title`)}</h2>
                                <p className="steps-duration">{t(`processPage.step${step}.duration`)}</p>
                                <p>{t(`processPage.step${step}.desc`)}</p>
                            </div>
                            <ul className="plain-list">{[1, 2, 3].map(detail => <li key={detail}>{t(`processPage.step${step}.detail${detail}`)}</li>)}</ul>
                        </li>
                    ))}
                </ol>
            </section>
            <section className="section">
                <div className="container two-columns">
                    <div>
                        <h2>{t('processPage.docs.title')}</h2>
                        <ul className="plain-list">{DOCUMENTS.map(key => <li key={key}>{t(`processPage.docs.${key}`)}</li>)}</ul>
                        <Link to="/documents" className="btn btn-outline">{t('processPage.docs.upload')}</Link>
                    </div>
                    <div>
                        <h2>{t('processPage.payment.title')}</h2>
                        <dl className="payments">
                            {PAYMENTS.map(key => <div key={key}><dt>{t(`processPage.payment.${key}`)}</dt><dd>{t(`processPage.payment.${key}.desc`)}</dd></div>)}
                        </dl>
                    </div>
                </div>
            </section>
            <section className="container section faq">
                <h2>{t('processPage.faq.title')}</h2>
                {QUESTIONS.map(question => (
                    <details key={question}>
                        <summary>{t(`processPage.faq.q${question}`)}</summary>
                        <p>{t(`processPage.faq.a${question}`)}</p>
                    </details>
                ))}
                <div className="actions">
                    <Link to="/order" className="btn btn-primary">{tx('اطلب سيارتك', 'Commander une voiture')}</Link>
                    <a href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">{tx('عندك سؤال آخر؟ راسلنا', 'Une autre question ? Écrivez-nous')}</a>
                </div>
            </section>
        </>
    )
}
