import { useEffect, useState } from 'react'
import HomePage from './pages/HomePage'
import SignUpPage from './pages/SignUpPage'
import WardrobePage from './pages/WardrobePage'
import GeneratorPage from './pages/GeneratorPage'
import RentPage from './pages/RentPage'
import { StudentProvider, useStudent } from './lib/student-context'
import Navbar from './components/Navbar'
import Footer from './components/Footer'

const ROUTES = [
  { path: '/', label: 'Home', page: HomePage },
  { path: '/signup', label: 'Sign Up', page: SignUpPage },
  { path: '/wardrobe', label: 'My Wardrobe', page: WardrobePage },
  { path: '/generator', label: 'AI Generator', page: GeneratorPage },
  { path: '/rent', label: 'Rent & Earn', page: RentPage },
]

function Router() {
  const { student, loading } = useStudent()
  const [route, setRoute] = useState(window.location.pathname)

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = (path) => {
    window.history.pushState(null, '', path)
    setRoute(path)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const active = ROUTES.find((r) => r.path === route) || ROUTES[0]
  const Page = active.page

  const guard = (path) => {
    if (loading) return <SplashScreen />
    if (!student && path !== '/' && path !== '/signup') {
      return <Gatekeeper onNavigate={navigate} />
    }
    return <Page onNavigate={navigate} />
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar route={route} onNavigate={navigate} routes={ROUTES} />
      <main className="flex-1">{guard(active.path)}</main>
      <Footer onNavigate={navigate} />
    </div>
  )
}

function SplashScreen() {
  return (
    <div className="flex items-center justify-center py-40">
      <div className="w-10 h-10 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" style={{ borderWidth: 3 }} />
    </div>
  )
}

function Gatekeeper({ onNavigate }) {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center animate-fade-up">
      <div className="text-5xl mb-4">🔐</div>
      <h1 className="font-display text-3xl font-bold mb-3">Almost there</h1>
      <p className="text-stone-500 mb-8 leading-relaxed">
        Sign up with your campus email first so we can verify you as a student from Taxila or Islamabad.
      </p>
      <button
        onClick={() => onNavigate('/signup')}
        className="px-6 py-3 bg-brand-600 text-white rounded-full font-semibold hover:bg-brand-700 transition-colors"
      >
        Create your student profile
      </button>
    </div>
  )
}

export default function App() {
  return (
    <StudentProvider>
      <Router />
    </StudentProvider>
  )
}
