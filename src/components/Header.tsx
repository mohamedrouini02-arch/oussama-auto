import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'

export default function Header() {
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const { pathname } = useLocation()
    const { language, setLanguage, tx } = useLanguage()

    useEffect(() => setIsMenuOpen(false), [pathname])

    useEffect(() => {
        if (!isMenuOpen) return
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setIsMenuOpen(false)
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [isMenuOpen])

    const links = [
        { path: '/inventory', label: tx('السيارات المتوفرة', 'Voitures disponibles') },
        { path: '/cars', label: tx('الموديلات والأسعار', 'Modèles et prix') },
        { path: '/process', label: tx('كيف نعمل', 'Comment ça marche') },
        { path: '/tracking', label: tx('تتبع طلبك', 'Suivre ma commande') },
        { path: '/about', label: tx('من نحن', 'À propos') },
        { path: '/contact', label: tx('تواصل معنا', 'Contact') },
    ]

    return (
        <header className="header">
            {isMenuOpen && <div className="header-backdrop" onClick={() => setIsMenuOpen(false)} />}
            <div className="container header-bar">
                <Link to="/" className="header-logo"><img src="/logo.svg" alt="Oussama Auto" width="812" height="218" /></Link>
                <nav className={`header-nav ${isMenuOpen ? 'is-open' : ''}`} id="main-menu" aria-label={tx('القائمة', 'Menu')}>
                    {links.map(link => <NavLink key={link.path} to={link.path}>{link.label}</NavLink>)}
                </nav>
                <div className="header-actions">
                    <button type="button" className="header-language" lang={language === 'ar' ? 'fr' : 'ar'} onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}>
                        {language === 'ar' ? 'Français' : 'العربية'}
                    </button>
                    <Link to="/order" className="btn btn-primary btn-sm">{tx('اطلب سيارة', 'Commander')}</Link>
                    <button type="button" className="header-menu" onClick={() => setIsMenuOpen(open => !open)} aria-expanded={isMenuOpen} aria-controls="main-menu" aria-label={tx('القائمة', 'Menu')}>
                        {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>
        </header>
    )
}
