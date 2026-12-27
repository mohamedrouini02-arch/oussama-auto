import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import ScrollToTop from './components/ScrollToTop'
import SmoothScroll from './components/SmoothScroll'
import WhatsAppButton from './components/WhatsAppButton'
import { LanguageProvider } from './context/LanguageContext'
import Home from './pages/Home'

const About = lazy(() => import('./pages/About'))
const CarDetails = lazy(() => import('./pages/CarDetails'))
const Cars = lazy(() => import('./pages/Cars'))
const Contact = lazy(() => import('./pages/Contact'))
const DocumentsUpload = lazy(() => import('./pages/DocumentsUpload'))
const Inventory = lazy(() => import('./pages/Inventory'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Order = lazy(() => import('./pages/Order'))
const OrderTracking = lazy(() => import('./pages/OrderTracking'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Process = lazy(() => import('./pages/Process'))
const ShippingForm = lazy(() => import('./pages/ShippingForm'))
const StockDetails = lazy(() => import('./pages/StockDetails'))

export default function App() {
    return (
        <LanguageProvider>
            <Router>
                <ScrollToTop />
                <SmoothScroll />
                <Header />
                <main>
                    <Suspense fallback={<div className="page-loading" />}>
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/inventory" element={<Inventory />} />
                            <Route path="/inventory/:id" element={<StockDetails />} />
                            <Route path="/stock" element={<Navigate to="/inventory" replace />} />
                            <Route path="/cars" element={<Cars />} />
                            <Route path="/cars/:id" element={<CarDetails />} />
                            <Route path="/order" element={<Order />} />
                            <Route path="/process" element={<Process />} />
                            <Route path="/about" element={<About />} />
                            <Route path="/contact" element={<Contact />} />
                            <Route path="/tracking" element={<OrderTracking />} />
                            <Route path="/shipping-form" element={<ShippingForm />} />
                            <Route path="/documents" element={<DocumentsUpload />} />
                            <Route path="/privacy" element={<Privacy />} />
                            <Route path="*" element={<NotFound />} />
                        </Routes>
                    </Suspense>
                </main>
                <Footer />
                <WhatsAppButton />
            </Router>
        </LanguageProvider>
    )
}
