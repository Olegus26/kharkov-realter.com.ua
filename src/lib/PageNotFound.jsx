import { useLocation, Link } from 'react-router-dom'
import { Building2, Home, KeyRound, Briefcase, ArrowRight, Phone } from 'lucide-react'
import SeoMeta from '@/components/seo/SeoMeta'

const QUICK_CATEGORIES = [
  { label: 'Квартири', to: '/flats', icon: Building2 },
  { label: 'Будинки', to: '/houses', icon: Home },
  { label: 'Оренда', to: '/orenda-kvartyr', icon: KeyRound },
  { label: 'Комерція', to: '/realtys', icon: Briefcase },
]

const PageNotFound = () => {
  const location = useLocation()
  const pageName = location.pathname.replace(/^\/+/, '')
  const showPathHint = pageName.length > 0 && pageName.length <= 60

  return (
    <section className="min-h-[70vh] pt-28 pb-16 px-4 sm:px-6 flex items-center justify-center bg-background">
      <SeoMeta title="Сторінку не знайдено (404)" noindex />

      <div className="max-w-2xl w-full bg-card border border-border rounded-3xl p-6 sm:p-10 text-center shadow-sm">
        <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-[#16325B] text-xs font-inter font-semibold tracking-wide uppercase mb-4">
          Помилка 404
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-[#16325B] mb-3 font-inter tracking-tight">
          Сторінку не знайдено
        </h1>

        <p className="text-muted-foreground leading-relaxed mb-4 font-inter text-sm sm:text-base max-w-xl mx-auto">
          Можливо, цей об&apos;єкт уже проданий або посилання застаріло. Оберіть потрібний розділ — у нашій базі щодня тисячі актуальних пропозицій у Харкові.
        </p>

        {showPathHint && (
          <p className="text-xs text-muted-foreground/80 font-mono mb-7 break-all">
            /{pageName}
          </p>
        )}

        <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3 ${showPathHint ? 'mb-7' : 'mt-6 mb-7'}`}>
          {QUICK_CATEGORIES.map(({ label, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              tabIndex={0}
              aria-label={`Перейти до розділу ${label}`}
              className="min-h-[76px] rounded-2xl border border-border bg-background hover:border-[#16325B]/40 hover:bg-slate-50 transition-all flex flex-col items-center justify-center gap-2 p-3 text-sm font-inter font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-[#16325B]/30"
            >
              <Icon className="w-5 h-5 text-[#16325B]" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            tabIndex={0}
            aria-label="Перейти на головну сторінку"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-[#16325B] to-[#1F4478] text-white text-sm font-inter font-semibold hover:opacity-95 transition-opacity shadow-sm focus:outline-none focus:ring-2 focus:ring-[#16325B]/40"
          >
            <span>Перейти на головну</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>

          <Link
            to="/kontakty"
            tabIndex={0}
            aria-label="Зв'язатися з експертом Харків Ріелтер"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl border border-border bg-white text-[#16325B] hover:bg-slate-50 text-sm font-inter font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#16325B]/30"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>Зв&apos;язатися з експертом</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default PageNotFound
