import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  TrendingUp,
  CheckCircle2,
  Phone,
  Send,
  ArrowRight,
  Check,
  DollarSign,
  Coffee,
  Car,
  ShieldCheck,
  Clock,
  ChevronRight,
  RotateCcw,
  Trophy,
  Flame,
  Zap,
  Briefcase,
  Mail,
  Calculator,
  FileText,
  Award,
  Medal,
  Crown,
  Rocket,
  Lightbulb,
  AlertCircle
} from 'lucide-react'
import VacancyForm from '@/components/realty/VacancyForm'
import SeoMeta from '@/components/seo/SeoMeta'
import JsonLd, { generateBreadcrumbSchema, generateVacancySchema } from '@/components/seo/JsonLd'
import GlassBanner from '@/components/realty/GlassBanner'
import {
  GENERAL_EMAIL,
  USD_TO_UAH_RATE,
  HR_NAME,
  HR_PHONE,
  HR_PHONE_RAW,
  HR_TELEGRAM_HANDLE,
  HR_TELEGRAM_URL,
} from '@/data/offices'

const DAILY_SCHEDULE = [
  {
    time: '10:00',
    title: 'Ранкова кава & свіжі ліди',
    icon: Coffee,
    color: 'text-amber-700 bg-amber-500/10 border-amber-500/25',
    desc: 'Зустрічаємося в комфортному офісі поруч з метро. Переглядаємо нові заявки покупців з CRM-системи, п’ємо каву та плануємо покази на день разом з наставником.'
  },
  {
    time: '11:30',
    title: 'Робота з базою та дзвінки',
    icon: Zap,
    color: 'text-sky-700 bg-sky-500/10 border-sky-500/25',
    desc: 'Домовляємося про перегляди об’єктів. Наша база автоматично підбирає варіанти під бюджет клієнта за 2 кліки — нічого не потрібно шукати вручну.'
  },
  {
    time: '13:30',
    title: 'Виїзний показ на локації',
    icon: Car,
    color: 'text-emerald-700 bg-emerald-500/10 border-emerald-500/25',
    desc: 'Зустрічаємося з покупцями біля квартири або ЖК. Показуємо переваги району, вид з вікна та планування. Клієнти закохуються у житло!'
  },
  {
    time: '15:30',
    title: 'Юридичний супровід та завдаток',
    icon: ShieldCheck,
    color: 'text-[#16325B] bg-[#16325B]/10 border-[#16325B]/25',
    desc: 'Корпоративний юрист агентства бере перевірку права власності та складання договору на себе. Ти лише фіксуєш домовленість сторін.'
  },
  {
    time: '17:00',
    title: 'Закриття угоди & виплата комісії',
    icon: Trophy,
    color: 'text-amber-700 bg-amber-500/10 border-amber-500/25',
    desc: 'Угода підписана у нотаріуса! Твоя винагорода (від $1 000 до $2 500 з однієї угоди) виплачується відразу в касі. Вітання від колег!'
  },
  {
    time: '18:30',
    title: 'Вільний вечір для себе',
    icon: CheckCircle2,
    color: 'text-purple-700 bg-purple-500/10 border-purple-500/25',
    desc: 'Жодних нічних змін і сидіння в офісі до ночі. Вечір належить тобі: тренування, вечеря з друзями або відпочинок.'
  }
]

const CAREER_LADDER = [
  {
    step: '01',
    level: 'Стажер',
    period: '1–2 місяці',
    income: '15 000 – 30 000 ₴',
    desc: 'Безкоштовна «Школа рієлтора», персональний ментор 24/7, спільні покази та перші успішні закриття угод під наглядом керівника.',
    color: 'border-sky-500/25 bg-sky-50 text-sky-800'
  },
  {
    step: '02',
    level: 'Експерт з нерухомості',
    period: '3–12 місяців',
    income: '30 000 – 60 000 ₴',
    desc: 'Власна база постійних клієнтів, рекомендації, стабільні 2–3 угоди на місяць, підвищений відсоток комісії.',
    color: 'border-emerald-500/25 bg-emerald-50 text-emerald-800'
  },
  {
    step: '03',
    level: 'Топ-брокер / VIP-напрямок',
    period: '1–2 роки',
    income: '60 000 – 100 000+ ₴',
    desc: 'Елітні квартири, пентхауси, комерційна нерухомість, інвестиційні пули. Ти формуєш особистий бренд та навчаєш новачків.',
    color: 'border-amber-500/30 bg-amber-50 text-amber-900'
  },
  {
    step: '04',
    level: 'Керівник філії / Партнер',
    period: 'від 2 років',
    income: '100 000+ ₴',
    desc: 'Керівництво одним із 13 офісів у Харкові, формування власної команди та отримання пасивного % від обороту відділення.',
    color: 'border-purple-500/25 bg-purple-50 text-purple-900'
  }
]

const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: 'Клієнт каже: «Шукаю 1-кімнатну біля метро до $18 000, але тільки з сучасним ремонтом». Твої дії?',
    options: [
      {
        text: 'Скажу, що таких цін давно немає, і закрию діалог',
        isCorrect: false,
        reaction: 'Занадто швидко здався! Гроші клієнта підуть іншому агенту.'
      },
      {
        text: 'Знайду затишну смарт-квартиру біля метро або розтермінування від забудовника та закрию угоду!',
        isCorrect: true,
        reaction: 'Бінго! Справжній брокер бачить рішення там, де інші бачать перешкоду.'
      }
    ]
  },
  {
    id: 2,
    question: 'Неділя, 19:30. Покупець телефонує: «Ми завтра вранці їдемо з міста, покажіть квартиру прямо зараз!». Що зробиш?',
    options: [
      {
        text: 'Одягаюся, замовляю таксі — це мій гарячий чек на $1 200 комісії!',
        isCorrect: true,
        reaction: 'Круто! Саме така швидкість робить наших рієлторів найбагатшими у Харкові.'
      },
      {
        text: '«У мене вихідний, наберіть у понеділок з 10:00»',
        isCorrect: false,
        reaction: 'Поки ти чекав понеділка, об’єкт купили через іншого рієлтора.'
      }
    ]
  },
  {
    id: 3,
    question: 'Що для тебе вирішальне при виборі роботи?',
    options: [
      {
        text: 'Сидіти на ставці від дзвінка до дзвінка і чекати 18:00',
        isCorrect: false,
        reaction: 'Це стабільно, але заробити на власну квартиру на ставці майже нереально.'
      },
      {
        text: 'Свобода, гнучкий графік і дохід без стелі, який залежить від моїх результатів',
        isCorrect: true,
        reaction: 'Ти наш кандидат на 100%! Саме таких людей ми шукаємо.'
      }
    ]
  }
]

const VacanciesPage = () => {
  // Income simulator state
  const [dealsCount, setDealsCount] = useState(2)
  const [avgPrice, setAvgPrice] = useState(35000)
  const [prefilledAbout, setPrefilledAbout] = useState('')

  // Interactive Quiz state
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizScore, setQuizScore] = useState(null)
  const [activeTimeIndex, setActiveTimeIndex] = useState(0)

  
  // Calculations
  const calculatedIncome = useMemo(() => {
    // Agency commission is 5% total, agent gets 50% on start, 55% at 3+ deals, 60% at 5+ deals
    const agentSplit = dealsCount >= 5 ? 0.6 : dealsCount >= 3 ? 0.55 : 0.5
    const totalAgencyCommission = dealsCount * avgPrice * 0.05
    const agentUsd = Math.round(totalAgencyCommission * agentSplit)
    const agentUah = Math.round(agentUsd * USD_TO_UAH_RATE)

    let rank = 'Швидкий старт'
    let rankDesc = 'Новачок з першого місяця. Впевнені гроші та перший досвід.'
    let rankBadgeColor = 'bg-amber-100 text-amber-950 border-amber-200 shadow-sm'
    let RankIcon = Award

    if (dealsCount >= 6) {
      rank = 'Легенда нерухомості'
      rankDesc = 'Твій заробіток перевищує зарплати сеньйор-айтівців! Рівень партнера.'
      rankBadgeColor = 'bg-purple-100 text-purple-950 border-purple-200 shadow-sm'
      RankIcon = Crown
    } else if (dealsCount >= 4) {
      rank = 'Топ-брокер Харкова'
      rankDesc = 'Еліта компанії. Черга з клієнтів за рекомендаціями.'
      rankBadgeColor = 'bg-emerald-100 text-emerald-950 border-emerald-200 shadow-sm'
      RankIcon = Trophy
    } else if (dealsCount >= 2) {
      rank = 'Профі переговорів'
      rankDesc = 'Стабільний високий дохід та повний контроль свого часу.'
      rankBadgeColor = 'bg-sky-100 text-[#16325B] border-sky-200 shadow-sm'
      RankIcon = Medal
    }

    return {
      agentUsd,
      agentUah,
      rank,
      rankDesc,
      rankBadgeColor,
      RankIcon
    }
  }, [dealsCount, avgPrice])

  const handleDealsChange = (e) => {
    setDealsCount(parseInt(e.target.value, 10))
  }

  const handlePriceChange = (e) => {
    setAvgPrice(parseInt(e.target.value, 10))
  }

  const handleSelectQuizOption = (questionId, optionIndex) => {
    const updated = { ...quizAnswers, [questionId]: optionIndex }
    setQuizAnswers(updated)

    // Check if all answered
    if (Object.keys(updated).length === QUIZ_QUESTIONS.length) {
      let correct = 0
      QUIZ_QUESTIONS.forEach((q) => {
        const chosen = updated[q.id]
        if (q.options[chosen]?.isCorrect) correct += 1
      })
      setQuizScore(correct)
    }
  }

  const handleResetQuiz = () => {
    setQuizAnswers({})
    setQuizScore(null)
  }

  const handleApplyWithIncome = () => {
    const text = `Цікавить дохід від ${calculatedIncome.agentUah.toLocaleString('uk-UA')} ₴ ($${calculatedIncome.agentUsd.toLocaleString('en-US')}) на місяць. Рівень: ${calculatedIncome.rank}.`
    setPrefilledAbout(text)
    const el = document.getElementById('apply')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleApplyWithQuiz = () => {
    const text = `Пройшов тест на рієлтора: результат ${quizScore}/${QUIZ_QUESTIONS.length} правильних відповідей! Готовий до співбесіди.`
    setPrefilledAbout(text)
    const el = document.getElementById('apply')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="pt-24 pb-20">
      <SeoMeta
        title="Вакансії рієлтора в Харкові | Робота в нерухомості з навчанням"
        description="Робота рієлтором у Харкові з безкоштовним навчанням та доходом від 45 000 до 150 000+ ₴. 13 офісів поруч з домом, підтримка наставника."
        url="/vakansii"
      />
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: 'Головна', url: '/' },
          { name: 'Вакансії', url: '/vakansii' },
        ])}
      />
      <JsonLd data={generateVacancySchema()} />

      {/* Header */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-b border-border">
        <p className="text-xs tracking-[0.25em] uppercase text-gold font-inter font-semibold mb-3">
          Кар&apos;єра · 13 філій у Харкові
        </p>
        <h1 className="font-cormorant font-extrabold tracking-tight text-5xl sm:text-7xl mb-6 text-foreground">
          Вакансії та кар'єра в нерухомості
        </h1>
        <p className="text-muted-foreground font-inter text-base sm:text-lg max-w-3xl leading-relaxed">
          Заробляй від 50 000 ₴ вже в перші місяці без попереднього досвіду. Ми надаємо безкоштовне навчання,
          персонального наставника та щогодинний потік ліквідних об'єктів.
        </p>

        {/* Quick navigation anchor pills: 1 clear primary CTA + 3 uniform secondary links */}
        <div className="flex flex-wrap gap-2.5 mt-8 font-inter">
          <a
            href="#apply"
            className="px-5 py-2.5 rounded-xl gradient-gold text-white text-xs font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-2 shadow-sm"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Подати анкету</span>
          </a>
          <a
            href="#simulator"
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200/90 text-[#16325B] text-xs font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-2 shadow-[0_1px_3px_rgba(22,50,91,0.04)]"
          >
            <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Калькулятор доходу</span>
          </a>
          <a
            href="#quiz"
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200/90 text-[#16325B] text-xs font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-2 shadow-[0_1px_3px_rgba(22,50,91,0.04)]"
          >
            <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Тест на рієлтора (60 сек)</span>
          </a>
          <a
            href="#day"
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200/90 text-[#16325B] text-xs font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-2 shadow-[0_1px_3px_rgba(22,50,91,0.04)]"
          >
            <Coffee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Один день з життя</span>
          </a>
        </div>
      </section>

      {/* Hero Vibrant Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <GlassBanner glassClassName="p-6 sm:p-11 text-left">
          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 backdrop-blur-md text-white text-xs font-semibold uppercase tracking-wider mb-5">
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>Відкритий набір · Менеджер з продажу</span>
            </div>

            <h2 className="font-cormorant font-extrabold text-3xl sm:text-5xl text-white mb-5 leading-tight">
              Стань господарем свого часу та доходу у Харкові
            </h2>

            <p className="text-blue-50/85 font-inter text-sm sm:text-base leading-relaxed mb-8">
              У нас немає нудної бюрократії, душних кабінетів та мікроменеджменту. Ми вчимо тебе перемагати на ринку нерухомості,
              допомагати сім&apos;ям знаходити затишний дім та отримувати гідну винагороду за кожну угоду.
            </p>

            {/* Metric counters grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              <div className="p-4 rounded-xl bg-white/10 border border-white/20 backdrop-blur-sm">
                <p className="text-2xl sm:text-3xl font-extrabold text-amber-300 font-cormorant">50-60%</p>
                <p className="text-[11px] text-blue-100/85 font-inter mt-1">комісії виплачується агенту</p>
              </div>
              <div className="p-4 rounded-xl bg-white/10 border border-white/20 backdrop-blur-sm">
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-300 font-cormorant">13 філій</p>
                <p className="text-[11px] text-blue-100/85 font-inter mt-1">у всіх районах Харкова</p>
              </div>
              <div className="p-4 rounded-xl bg-white/10 border border-white/20 backdrop-blur-sm">
                <p className="text-2xl sm:text-3xl font-extrabold text-sky-300 font-cormorant">0 грн</p>
                <p className="text-[11px] text-blue-100/85 font-inter mt-1">вартість навчання з ментором</p>
              </div>
              <div className="p-4 rounded-xl bg-white/10 border border-white/20 backdrop-blur-sm">
                <p className="text-2xl sm:text-3xl font-extrabold text-amber-200 font-cormorant">24/7</p>
                <p className="text-[11px] text-blue-100/85 font-inter mt-1">юридична підтримка угод</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="#simulator"
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-white text-[#16325B] font-bold rounded-full text-xs tracking-wider uppercase font-inter hover:-translate-y-0.5 hover:shadow-lg transition-all shadow-md"
              >
                <span>Розрахувати свій дохід</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href={`tel:${HR_PHONE_RAW}`}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs tracking-wider uppercase font-inter font-semibold transition-colors"
              >
                <Phone className="w-4 h-4 text-amber-300" />
                <span>HR {HR_NAME} · 095 172 59 04</span>
              </a>
            </div>
          </div>
          </GlassBanner>
        </motion.div>
      </section>

      {/* Interactive Simulator Section */}
      <section id="simulator" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-24 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 text-gold text-xs uppercase font-inter font-bold tracking-wider mb-3">
            <DollarSign className="w-3.5 h-3.5" />
            <span>Інтерактивний калькулятор</span>
          </div>
          <h2 className="font-cormorant font-extrabold text-4xl sm:text-5xl text-foreground mb-4">
            Скільки ти заробиш рієлтором?
          </h2>
          <p className="text-muted-foreground font-inter text-sm sm:text-base">
            Рухай повзунки кількості угод та середнього чека об'єкта, щоб побачити свій реальний щомісячний дохід.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Sliders Box */}
          <div className="lg:col-span-7 surface-card rounded-2xl p-6 sm:p-10 flex flex-col justify-between">
            <div className="space-y-8">
              {/* Slider 1: Deals */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-inter">
                    Кількість угод на місяць
                  </span>
                  <span className="text-2xl font-extrabold text-foreground font-cormorant px-3 py-1 bg-muted rounded-xl">
                    {dealsCount} {dealsCount === 1 ? 'угода' : dealsCount < 5 ? 'угоди' : 'угод'}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="6"
                  step="1"
                  value={dealsCount}
                  onChange={handleDealsChange}
                  className="w-full h-3 bg-muted rounded-lg appearance-none cursor-pointer accent-gold focus:outline-none"
                  aria-label="Кількість угод на місяць"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground font-inter mt-2">
                  <span>1 (Старт новачка)</span>
                  <span>3 (Середній агент)</span>
                  <span>6+ (Топ-брокер)</span>
                </div>
              </div>

              {/* Slider 2: Average Property Price */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-inter">
                    Середня вартість об'єкта
                  </span>
                  <span className="text-2xl font-extrabold text-foreground font-cormorant px-3 py-1 bg-muted rounded-xl">
                    ${avgPrice.toLocaleString('en-US')}
                  </span>
                </div>
                <input
                  type="range"
                  min="20000"
                  max="90000"
                  step="5000"
                  value={avgPrice}
                  onChange={handlePriceChange}
                  className="w-full h-3 bg-muted rounded-lg appearance-none cursor-pointer accent-gold focus:outline-none"
                  aria-label="Середня вартість об'єкта"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground font-inter mt-2">
                  <span>$20 000 (Смарт-житло)</span>
                  <span>$45 000 (2-3к квартира)</span>
                  <span>$90 000 (Новобудова / Будинок)</span>
                </div>
              </div>

              {/* Perks Checklist */}
              <div className="pt-4 border-t border-border/60">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-inter mb-3">
                  Що ти отримуєш від «Харків Ріелтер» безкоштовно:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-inter text-xs text-foreground/80">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Постійні вхідні ліди з реклами</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Юридична перевірка об'єктів</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Виплата комісії в день угоди</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Офіс поруч з домом (13 філій)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground font-inter">
              <span>* Розрахунок орієнтовний на базі комісії агентства 5%</span>
              <span className="font-semibold text-gold">Курс: {USD_TO_UAH_RATE} ₴/$</span>
            </div>
          </div>

          {/* Result Card */}
          <GlassBanner compact className="lg:col-span-5 flex" glassClassName="w-full p-6 sm:p-8 flex flex-col justify-between text-white">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="text-[11px] font-bold uppercase tracking-widest text-blue-100/80 font-inter">
                  Твій прогноз доходу:
                </span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border font-inter ${calculatedIncome.rankBadgeColor}`}>
                  <calculatedIncome.RankIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{calculatedIncome.rank}</span>
                </span>
              </div>

              <div className="mb-6">
                <p className="font-cormorant font-extrabold text-5xl sm:text-6xl text-white tracking-tight leading-none">
                  {calculatedIncome.agentUah.toLocaleString('uk-UA')} ₴
                </p>
                <p className="text-xl sm:text-2xl font-bold text-amber-300 font-inter mt-2">
                  ≈ ${calculatedIncome.agentUsd.toLocaleString('en-US')} / місяць
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md mb-6">
                <p className="text-xs text-blue-50/90 font-inter leading-relaxed">
                  {calculatedIncome.rankDesc}
                </p>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={handleApplyWithIncome}
                className="w-full py-4 bg-white text-[#16325B] font-bold rounded-full text-xs tracking-wider uppercase font-inter hover:-translate-y-0.5 hover:shadow-lg transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>Хочу такий дохід — Подати анкету</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <p className="text-[11px] text-blue-100/75 text-center mt-3 font-inter">
                Безкоштовно навчимо закривати угоди за 10 днів
              </p>
            </div>
          </GlassBanner>
        </div>
      </section>

      {/* Interactive Quiz Section */}
      <section id="quiz" className="bg-secondary/30 py-20 sm:py-24 scroll-mt-24 border-y border-border">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#16325B]/10 text-[#16325B] text-xs uppercase font-inter font-bold tracking-wider mb-3">
              <Zap className="w-3.5 h-3.5" />
              <span>Експрес-тест за 60 секунд</span>
            </div>
            <h2 className="font-cormorant font-extrabold text-4xl sm:text-5xl text-foreground mb-4">
              Чи вийде з тебе топовий рієлтор?
            </h2>
            <p className="text-muted-foreground font-inter text-sm sm:text-base">
              Перевір своє брокерське чуття у 3 типових життєвих ситуаціях. Жодних нудних питань — тільки практика!
            </p>
          </div>

          <div className="space-y-6">
            {QUIZ_QUESTIONS.map((q, qIndex) => {
              const selectedOption = quizAnswers[q.id]
              const hasAnswered = selectedOption !== undefined

              return (
                <div
                  key={q.id}
                  className="surface-card rounded-2xl p-6 sm:p-8 transition-all"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <span className="w-7 h-7 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center shrink-0 font-inter">
                      {qIndex + 1}
                    </span>
                    <h3 className="font-inter font-bold text-base sm:text-lg text-foreground">
                      {q.question}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    {q.options.map((opt, optIndex) => {
                      const isChosen = selectedOption === optIndex

                      return (
                        <button
                          key={optIndex}
                          type="button"
                          onClick={() => handleSelectQuizOption(q.id, optIndex)}
                          className={`p-4 rounded-xl text-left font-inter text-sm transition-all border ${
                            isChosen
                              ? opt.isCorrect
                                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-950 font-semibold ring-2 ring-emerald-500/30'
                                : 'bg-rose-500/15 border-rose-500 text-rose-950 font-semibold ring-2 ring-rose-500/30'
                              : 'bg-muted/50 border-border/70 hover:bg-muted text-foreground/80'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">
                              {optIndex === 0 ? 'A' : 'B'}
                            </span>
                            <span>{opt.text}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {hasAnswered && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`mt-4 p-3.5 rounded-xl text-xs font-inter leading-relaxed flex items-start gap-2.5 ${
                        q.options[selectedOption].isCorrect
                          ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {q.options[selectedOption].isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span>{q.options[selectedOption].reaction}</span>
                    </motion.div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Quiz Result Celebration Card */}
          {quizScore !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-10 p-8 sm:p-10 rounded-2xl bg-gradient-to-b from-white via-[#F8FBFF] to-[#EEF5FC] border border-slate-200/90 text-center shadow-[0_8px_28px_rgba(22,50,91,0.08)]"
            >
              {quizScore === 3 ? (
                <Flame className="w-12 h-12 text-amber-700 mx-auto mb-4" aria-hidden="true" />
              ) : quizScore === 2 ? (
                <Rocket className="w-12 h-12 text-navy mx-auto mb-4" aria-hidden="true" />
              ) : (
                <Lightbulb className="w-12 h-12 text-amber-700 mx-auto mb-4" aria-hidden="true" />
              )}
              <p className="text-xs font-bold uppercase tracking-widest text-gold font-inter mb-2">
                Тест пройдено! Твій результат:
              </p>
              <h3 className="font-cormorant font-extrabold text-3xl sm:text-4xl text-foreground mb-3">
                {quizScore === 3
                  ? '100% Природжений топ-брокер!'
                  : quizScore === 2
                  ? 'Відмінний потенціал у продажах!'
                  : 'Тобі потрібен сильний наставник!'}
              </h3>
              <p className="text-muted-foreground font-inter text-sm max-w-lg mx-auto mb-6 leading-relaxed">
                {quizScore === 3
                  ? 'Ти мислиш як успішний підприємець! З нашою щогодинною базою об’єктів та юридичною підтримкою ти закриєш першу угоду за 3 тижні.'
                  : 'У тебе є інтуїція та бажання розвиватися. Наші безкоштовні тренінги та персональний наставник доведуть твої навички до ідеалу.'}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleApplyWithQuiz}
                  className="px-8 py-3.5 gradient-gold text-white font-bold rounded-full text-xs tracking-wider uppercase font-inter hover:opacity-90 transition-opacity shadow-md flex items-center gap-2"
                >
                  <span>Зберегти результат та надіслати анкету</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="px-6 py-3.5 rounded-full border border-border text-foreground hover:bg-muted text-xs font-semibold font-inter transition-colors flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Пройти ще раз</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* Interactive Day in the Life Section */}
      <section id="day" className="max-w-7xl mx-auto px-6 py-20 sm:py-24 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 text-gold text-xs uppercase font-inter font-bold tracking-wider mb-3">
            <Clock className="w-3.5 h-3.5" />
            <span>Хронометраж успіху</span>
          </div>
          <h2 className="font-cormorant font-extrabold text-4xl sm:text-5xl text-foreground mb-4">
            Один день з життя рієлтора
          </h2>
          <p className="text-muted-foreground font-inter text-sm sm:text-base">
            Як проходить реальний робочий день без нудної рутини, начальників та будильників на 7 ранку.
          </p>
        </div>

        {/* Time Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {DAILY_SCHEDULE.map((item, index) => {
            const isActive = activeTimeIndex === index
            return (
              <button
                key={item.time}
                type="button"
                onClick={() => setActiveTimeIndex(index)}
                className={`px-4 py-2 rounded-full text-xs font-semibold font-inter transition-all duration-200 border ${
                  isActive
                    ? 'bg-navy text-white border-navy shadow-md scale-105'
                    : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted'
                }`}
              >
                {item.time} · {item.title.split(' ')[0]}
              </button>
            )
          })}
        </div>

        {/* Active Schedule Card */}
        <div className="max-w-3xl mx-auto surface-card rounded-2xl p-8 sm:p-12 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {(() => {
              const current = DAILY_SCHEDULE[activeTimeIndex]
              const IconComp = current.icon

              return (
                <motion.div
                  key={current.time}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center justify-between mb-6">
                    <span className="font-cormorant font-extrabold text-4xl sm:text-5xl text-gold">
                      {current.time}
                    </span>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${current.color}`}>
                      <IconComp className="w-6 h-6" />
                    </div>
                  </div>

                  <h3 className="font-cormorant font-bold text-2xl sm:text-3xl text-foreground mb-4">
                    {current.title}
                  </h3>

                  <p className="text-muted-foreground font-inter text-base sm:text-lg leading-relaxed mb-8">
                    {current.desc}
                  </p>

                  <div className="flex items-center justify-between pt-6 border-t border-border/60">
                    <button
                      type="button"
                      disabled={activeTimeIndex === 0}
                      onClick={() => setActiveTimeIndex((prev) => Math.max(0, prev - 1))}
                      className="text-xs font-semibold font-inter text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors py-2 px-2 -ml-2"
                    >
                      ← Попередній етап
                    </button>
                    <span className="text-xs text-muted-foreground font-inter">
                      {activeTimeIndex + 1} з {DAILY_SCHEDULE.length}
                    </span>
                    <button
                      type="button"
                      disabled={activeTimeIndex === DAILY_SCHEDULE.length - 1}
                      onClick={() => setActiveTimeIndex((prev) => Math.min(DAILY_SCHEDULE.length - 1, prev + 1))}
                      className="text-xs font-semibold font-inter text-gold hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors flex items-center gap-1 py-2 px-2 -mr-2"
                    >
                      <span>Наступний</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              )
            })()}
          </AnimatePresence>
        </div>
      </section>

      {/* Career Ladder Section */}
      <section className="bg-secondary/30 py-20 sm:py-24 border-y border-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 text-gold text-xs uppercase font-inter font-bold tracking-wider mb-3">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Твій кар'єрний ліфт</span>
            </div>
            <h2 className="font-cormorant font-extrabold text-4xl sm:text-5xl text-foreground mb-4">
              Шлях від новачка до партнера філії
            </h2>
            <p className="text-muted-foreground font-inter text-sm sm:text-base">
              У нас немає штучних перешкод для росту. Кожен крок прозорий і залежить лише від твоїх амбіцій.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CAREER_LADDER.map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="surface-card surface-card-hover rounded-2xl p-6 sm:p-8 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-cormorant font-extrabold text-3xl text-gold/75 group-hover:text-gold transition-colors">
                      {item.step}
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground font-inter px-2.5 py-1 bg-muted rounded-full">
                      {item.period}
                    </span>
                  </div>

                  <h3 className="font-cormorant font-bold text-2xl text-foreground mb-2">
                    {item.level}
                  </h3>

                  <div className={`inline-block px-3 py-1 rounded-xl text-xs font-bold font-inter mb-4 border ${item.color}`}>
                    {item.income}
                  </div>

                  <p className="text-muted-foreground font-inter text-xs leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-border/50 flex items-center gap-2 text-xs font-semibold text-gold font-inter">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Швидкий перехід</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Application Form Section */}
      <section id="apply" className="bg-secondary/40 py-20 sm:py-24 scroll-mt-24 border-t border-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left: Benefits & Pitch */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 text-gold text-xs uppercase font-inter font-bold tracking-wider mb-3">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Відділ кадрів</span>
                </div>
                <h2 className="font-cormorant font-extrabold text-4xl sm:text-5xl text-foreground mb-4">
                  Зроби перший крок до нової професії
                </h2>
                <p className="text-muted-foreground font-inter text-sm sm:text-base leading-relaxed">
                  Заповни коротку анкету прямо зараз. Наш HR-менеджер зв'яжеться з тобою, відповість на всі питання та запросить на чашку кави в зручний для тебе офіс.
                </p>
              </div>

              {/* HR Card */}
              <div className="p-6 rounded-2xl surface-card space-y-4 font-inter">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full gradient-gold flex items-center justify-center text-white font-bold text-lg">
                    HR
                  </div>
                  <div>
                    <p className="font-bold text-foreground text-sm">{HR_NAME} · HR-менеджер</p>
                    <p className="text-xs text-muted-foreground">Відділ підбору персоналу «Харків Ріелтер»</p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-border/60">
                  <a
                    href={`tel:${HR_PHONE_RAW}`}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/60 hover:bg-muted text-foreground text-xs font-semibold transition-colors"
                  >
                    <Phone className="w-4 h-4 text-gold shrink-0" />
                    <span>{HR_PHONE}</span>
                  </a>
                  <a
                    href={HR_TELEGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-xl bg-[#0088cc]/10 hover:bg-[#0088cc]/20 text-[#005f8f] text-xs font-semibold transition-colors"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>Telegram: {HR_TELEGRAM_HANDLE}</span>
                  </a>
                  <a
                    href={`mailto:${GENERAL_EMAIL}`}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/60 hover:bg-muted text-foreground text-xs font-semibold transition-colors"
                  >
                    <Mail className="w-4 h-4 text-gold shrink-0" />
                    <span>{GENERAL_EMAIL}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right: Form */}
            <div className="lg:col-span-7 surface-card rounded-2xl p-6 sm:p-10">
              <h3 className="font-cormorant font-bold text-2xl sm:text-3xl text-foreground mb-2">
                Анкета кандидата
              </h3>
              <p className="text-muted-foreground font-inter text-xs sm:text-sm mb-6">
                Заповнення займає менше 1 хвилини. Досвід не обов'язковий — ми навчимо всього з нуля.
              </p>

              <VacancyForm initialAbout={prefilledAbout} />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default VacanciesPage
