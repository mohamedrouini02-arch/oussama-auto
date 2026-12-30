import { createContext, useContext, useState, ReactNode, useEffect, useMemo } from 'react'
import { translations, Language } from '../i18n'
import { keepNumbers } from '../lib/bidi'

interface LanguageContextType {
    language: Language
    setLanguage: (lang: Language) => void
    /** Text from the i18n files, by key */
    t: (key: string) => string
    /** Picks between two texts written in place */
    tx: <T>(ar: T, fr: T) => T
    isRTL: boolean
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

const isLanguage = (value: string | null): value is Language => value === 'ar' || value === 'fr'

/** A link can force the language with ?lang=fr. Otherwise the last choice is kept. */
function initialLanguage(): Language {
    const fromLink = new URLSearchParams(window.location.search).get('lang')
    if (isLanguage(fromLink)) return fromLink
    const saved = localStorage.getItem('language')
    return isLanguage(saved) ? saved : 'ar'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguage] = useState<Language>(initialLanguage)

    useEffect(() => {
        const direction = language === 'ar' ? 'rtl' : 'ltr'
        document.documentElement.dir = direction
        document.documentElement.lang = language
        document.body.dir = direction
        document.body.setAttribute('data-lang', language)
        localStorage.setItem('language', language)
    }, [language])

    const value = useMemo<LanguageContextType>(
        () => ({
            language,
            setLanguage,
            t: key => keepNumbers(translations[language][key] || key),
            tx: (ar, fr) => (language === 'ar' ? ar : fr),
            isRTL: language === 'ar',
        }),
        [language],
    )

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
    const context = useContext(LanguageContext)
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider')
    }
    return context
}
