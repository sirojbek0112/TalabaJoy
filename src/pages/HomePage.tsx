import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  ChevronDown,
  Home,
  KeyRound,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { AccommodationType, DecoratedListing } from '../types';
import { api, formatUzs, pickText } from '../lib/api';
import { ListingCard } from '../components/ui/ListingCard';
import { SmartImage } from '../components/ui/SmartImage';

gsap.registerPlugin(ScrollTrigger);

const HERO_IMG = '/src/assets/images/hero_tashkent_residence_1798273922008.jpg';
const LOUNGE_IMG = '/src/assets/images/roommate_study_lounge_1798273924295.jpg';

const CATEGORIES: { type: AccommodationType; icon: typeof Home }[] = [
  { type: 'student_dormitory', icon: Building2 },
  { type: 'private_dormitory', icon: KeyRound },
  { type: 'apartment', icon: Home },
  { type: 'shared_apartment', icon: Users },
  { type: 'private_room', icon: Lock },
  { type: 'shared_room', icon: BedDouble },
];

const DEMO_TESTIMONIALS = {
  uz: [
    {
      name: 'Azizbek N. (Namuna)',
      meta: 'TATU · 3-kurs · Toshkent',
      quote: "TATU ga piyoda 4 daqiqalik loftni shu yerdan topdim. Xonadoshim ham IT yo‘nalishida bo‘lgani uchun o‘qishga juda qulay.",
    },
    {
      name: 'Madina A. (Namuna)',
      meta: 'WIUT · 2-kurs · Toshkent',
      quote: "Oldin telegram guruhlarda soatlab qidirardim. Bu yerda byudjet va tozalik darajasiga qarab mos xonadosh darhol chiqdi.",
    },
    {
      name: 'Dilnoza S. (Namuna)',
      meta: 'SamDU · 1-kurs · Samarqand',
      quote: "Boshqa viloyatdan ko‘chib kelganimda rasmiy TTJ va xususiy variantlarni bir joyda solishtirish juda katta yordam berdi.",
    },
  ],
  ru: [
    {
      name: 'Азизбек Н. (Демо)',
      meta: 'ТУИТ · 3 курс · Ташкент',
      quote: 'Нашел лофт в 4 минутах от ТУИТ. Сосед тоже учится на IT — удобно и учиться, и делить аренду.',
    },
    {
      name: 'Мадина А. (Демо)',
      meta: 'WIUT · 2 курс · Ташкент',
      quote: 'Раньше часами искала в каналах. Здесь сразу подобрался вариант с реальной совместимостью по режиму сна.',
    },
    {
      name: 'Дильноза С. (Демо)',
      meta: 'СамГУ · 1 курс · Самарканд',
      quote: 'Удобно, что официальные общежития и частные квартиры четко разделены и видны расстояния до вуза.',
    },
  ],
  en: [
    {
      name: 'Azizbek N. (Demo)',
      meta: 'TUIT · Year 3 · Tashkent',
      quote: 'Found a shared loft four minutes from TUIT and matched with another software engineering student before moving.',
    },
    {
      name: 'Madina A. (Demo)',
      meta: 'WIUT · Year 2 · Tashkent',
      quote: 'Compatibility filters saved me weeks of scrolling through Telegram chats trying to guess living habits.',
    },
    {
      name: 'Dilnoza S. (Demo)',
      meta: 'SamSU · Year 1 · Samarkand',
      quote: 'Seeing official university dorms separated clearly from private listings made moving cities far less stressful.',
    },
  ],
};

const FAQ_ITEMS = {
  uz: [
    {
      q: "TalabaJoy orqali e'lon joylash bepulmi?",
      a: "Ha, hozirda talabalar va uy egalari uchun ro'yxatdan o'tish va e'lon joylashtirish to'liq bepul.",
    },
    {
      q: 'Xonadosh moslik foizi qanday hisoblanadi?',
      a: "Algoritm faqat profilingizda saqlangan real ma'lumotlarni solishtiradi: byudjet kesishishi (25%), shahar (20%), universitet (15%), tozalik (15%), uyqu rejimi (12%), chekish (8%) va o'qish odati (5%).",
    },
    {
      q: "«Tasdiqlangan» belgisi nimani anglatadi?",
      a: "Bu belgi faqat administrator tomonidan hujjatlar yoki uy-joy ma'lumotlari tekshirilib tasdiqlangandan keyin beriladi.",
    },
    {
      q: "Rasmiy universitet TTJ bilan xususiy yotoqxona farqi nima?",
      a: "Rasmiy TTJ universitetga qarashli bo'lib, ariza my.gov.uz yoki dekanat orqali topshiriladi. Xususiy yotoqxonalar esa bevosita egasi bilan shartnoma asosida band qilinadi.",
    },
  ],
  ru: [
    {
      q: 'Размещение объявления на TalabaJoy бесплатно?',
      a: 'Да, регистрация и публикация объявлений сейчас полностью бесплатны для студентов и владельцев.',
    },
    {
      q: 'Как рассчитывается процент совместимости?',
      a: 'Алгоритм сравнивает реальные параметры профиля: бюджет (25%), город (20%), вуз (15%), чистоплотность (15%), режим сна (12%), курение (8%) и стиль учебы (5%).',
    },
    {
      q: 'Что означает отметка «Проверено»?',
      a: 'Она присваивается только после фактической проверки объявления или документов администратором платформы.',
    },
    {
      q: 'В чем разница между официальным и частным общежитием?',
      a: 'Официальные общежития управляются вузом и оформляются через my.gov.uz или деканат. Частные работают по прямому договору с владельцем.',
    },
  ],
  en: [
    {
      q: 'Is posting a listing on TalabaJoy free?',
      a: 'Yes, creating an account and submitting student accommodation listings is free.',
    },
    {
      q: 'How is the roommate compatibility score calculated?',
      a: 'It is computed strictly from stored preferences: budget overlap (25%), city (20%), university (15%), cleanliness (15%), sleep schedule (12%), smoking (8%), and study habits (5%).',
    },
    {
      q: 'What does the Verified marker mean?',
      a: 'It is only shown after an administrator reviews and approves a verification request.',
    },
    {
      q: 'How do official dormitories differ from private residences?',
      a: 'Official dormitories belong to universities with applications via my.gov.uz or the housing office. Private residences contract directly with students.',
    },
  ],
};

function AnimatedCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obj = { val: 0 };
    const anim = gsap.to(obj, {
      val: value,
      duration: 1.1,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 90%',
        once: true,
      },
      onUpdate: () => setDisplay(Math.round(obj.val)),
    });
    return () => {
      anim.kill();
    };
  }, [value]);

  return (
    <span ref={ref} className="font-mono tabular-nums">
      {display}
    </span>
  );
}

export function HomePage() {
  const { lang, t, navigate, meta } = useApp();
  const [featured, setFeatured] = useState<DecoratedListing[]>([]);
  const [recent, setRecent] = useState<DecoratedListing[]>([]);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const heroRef = useRef<HTMLElement>(null);
  const sectionsRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const heroCardY = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);

  useEffect(() => {
    api<{ items: DecoratedListing[] }>('/api/accommodations?featured=true&limit=6')
      .then((res) => setFeatured(res.items))
      .catch(() => {});
    api<{ items: DecoratedListing[] }>('/api/accommodations?sort=newest&limit=3')
      .then((res) => setRecent(res.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionsRef.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.72,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
    }, sectionsRef);
    return () => ctx.revert();
  }, []);

  const heroWords = t.hero.title.split(' ');
  const heroSpotlight = featured[0];

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city) params.set('city', city);
    if (type) params.set('type', type);
    const qs = params.toString();
    navigate(qs ? `/search?${qs}` : '/search');
  };

  return (
    <div ref={sectionsRef} className="relative z-10">
      {/* HERO SECTION */}
      <section ref={heroRef} className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-24 lg:pt-20 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="text-sm font-medium text-[#A78BFA]"
              >
                {t.hero.kicker}
              </motion.p>

              <h1 className="font-display text-[clamp(2.35rem,4.4vw,4rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-white">
                {heroWords.map((word, idx) => (
                  <motion.span
                    key={`${word}-${idx}`}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.52,
                      delay: 0.08 + idx * 0.06,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`inline-block mr-[0.26em] ${
                      idx >= heroWords.length - 2 ? 'gradient-text' : ''
                    }`}
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-xl text-base sm:text-lg leading-relaxed text-[#94A3B8]"
              >
                {t.hero.subtitle}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.54, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-center gap-3.5 pt-2"
              >
                <button
                  type="button"
                  onClick={() => navigate('/search')}
                  className="btn-primary-gradient group inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white focus-ring"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/roommates')}
                  className="group inline-flex items-center gap-2 rounded-xl border border-slate-400/20 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] hover:border-[#8B5CF6]/55 hover:bg-white/[0.07] transition-all duration-200 focus-ring"
                >
                  <Users className="h-4 w-4 text-[#38BDF8] transition-transform group-hover:scale-110" />
                  <span>{t.hero.secondaryCta}</span>
                </button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.5 }}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 text-xs text-[#94A3B8]"
              >
                <span>{t.hero.trust1}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.trust2}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.trust3}</span>
              </motion.div>
            </div>

            {/* Right Visual Composition with Parallax */}
            <div className="relative lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.94, clipPath: 'inset(8% 0% 8% 0% round 24px)' }}
                animate={{ opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 24px)' }}
                transition={{ delay: 0.22, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="relative aspect-[16/11] w-full overflow-hidden rounded-3xl border border-slate-400/20 shadow-[0_32px_90px_-30px_rgba(139,92,246,0.35)]"
              >
                <motion.div style={{ y: heroImgY }} className="h-[116%] w-full -mt-[8%]">
                  <SmartImage
                    src={HERO_IMG}
                    alt="Tashkent modern student residence at twilight"
                    loading="eager"
                    className="h-full w-full object-cover"
                  />
                </motion.div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B14]/80 via-[#080B14]/15 to-transparent" />
              </motion.div>

              {/* Floating Preview Card */}
              {heroSpotlight && (
                <motion.button
                  type="button"
                  style={{ y: heroCardY }}
                  initial={{ opacity: 0, y: 24, x: -16 }}
                  animate={{ opacity: 1, y: 0, x: 0 }}
                  transition={{ delay: 0.62, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => navigate(`/listings/${heroSpotlight.id}`)}
                  className="hidden sm:flex glass-panel absolute -bottom-7 left-6 right-auto max-w-xs items-center gap-3.5 rounded-2xl p-3.5 text-left shadow-2xl hover:border-[#8B5CF6]/55 transition-colors focus-ring"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                    <SmartImage
                      src={heroSpotlight.images[0]}
                      alt={pickText(heroSpotlight.title, lang)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-[#38BDF8] truncate">
                      {pickText(heroSpotlight.cityName, lang)} · {heroSpotlight.university?.shortName}
                    </div>
                    <div className="text-sm font-semibold text-white truncate">
                      {pickText(heroSpotlight.title, lang)}
                    </div>
                    <div className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                      {formatUzs(heroSpotlight.priceMonthlyUzs, lang)} {t.labels.perMonth}
                    </div>
                  </div>
                </motion.button>
              )}
            </div>
          </div>

          {/* Search Bar Panel */}
          <motion.form
            onSubmit={handleHeroSearch}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.56, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel mt-12 lg:mt-16 grid grid-cols-1 gap-3 rounded-2xl p-3 sm:grid-cols-2 lg:grid-cols-12 items-center shadow-[0_24px_70px_-28px_rgba(0,0,0,0.9)]"
          >
            <div className="relative lg:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.hero.searchPlaceholder}
                className="h-12 w-full rounded-xl bg-[#0E1424]/80 border border-slate-400/12 pl-10 pr-4 text-sm text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none transition-colors"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-12 w-full rounded-xl bg-[#0E1424]/80 border border-slate-400/12 px-3.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none transition-colors"
              >
                <option value="">{t.hero.cityAny}</option>
                {(meta?.cities || []).map((c) => (
                  <option key={c.id} value={c.slug}>{pickText(c.name, lang)}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="h-12 w-full rounded-xl bg-[#0E1424]/80 border border-slate-400/12 px-3.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none transition-colors"
              >
                <option value="">{t.hero.typeAny}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.type} value={c.type}>{t.types[c.type]}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                className="btn-primary-gradient h-12 w-full rounded-xl text-sm font-semibold text-white focus-ring"
              >
                {t.hero.searchBtn}
              </button>
            </div>
          </motion.form>
        </div>
      </section>

      {/* 1. PLATFORM STATISTICS */}
      <section className="gsap-reveal border-y border-slate-400/12 bg-[#0E1424]/60">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {[
              { label: t.home.statListings, val: meta?.stats.totalActiveListings || 0 },
              { label: t.home.statVerified, val: meta?.stats.verifiedListings || 0 },
              { label: t.home.statStudents, val: meta?.stats.totalStudents || 0 },
              { label: t.home.statUniversities, val: meta?.stats.totalUniversities || 0 },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                  <AnimatedCounter value={s.val} />
                </div>
                <div className="text-xs sm:text-sm text-[#94A3B8]">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. ACCOMMODATION CATEGORIES */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {t.home.categoriesTitle}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#94A3B8]">{t.home.categoriesSub}</p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map(({ type: catType, icon: Icon }) => (
            <button
              key={catType}
              type="button"
              onClick={() => navigate(`/search?type=${catType}`)}
              className="group glass-card glass-card-hover flex flex-col items-start gap-4 rounded-2xl p-5 text-left focus-ring"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#A78BFA] transition-colors group-hover:bg-[#8B5CF6] group-hover:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold text-white leading-snug">
                {t.types[catType]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. FEATURED LISTINGS */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {t.home.featuredTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">{t.home.featuredSub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#A78BFA] hover:text-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
          >
            {t.home.viewAll}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((listing, i) => (
            <ListingCard key={listing.id} listing={listing} index={i} />
          ))}
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {t.home.howTitle}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#94A3B8]">{t.home.howSub}</p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            { num: '01', title: t.home.step1Title, desc: t.home.step1Desc },
            { num: '02', title: t.home.step2Title, desc: t.home.step2Desc },
            { num: '03', title: t.home.step3Title, desc: t.home.step3Desc },
            { num: '04', title: t.home.step4Title, desc: t.home.step4Desc },
          ].map((step) => (
            <div key={step.num} className="glass-card rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-mono text-xs font-semibold text-[#38BDF8]">{step.num}.</span>
              <h3 className="font-display text-lg font-semibold text-white">{step.title}</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. FIND A ROOMMATE SPOTLIGHT */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="glass-card overflow-hidden rounded-3xl grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center gap-6">
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {t.home.roommateSectionTitle}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#94A3B8]">
              {t.home.roommateSectionDesc}
            </p>
            <div className="grid grid-cols-3 gap-4 border-y border-slate-400/12 py-5 text-xs text-[#CBD5E1]">
              <div>
                <div className="font-mono text-lg font-semibold text-[#A78BFA] tabular-nums">25%</div>
                <div className="text-[#94A3B8] mt-0.5">{t.search.minPrice.replace('Min ', '')}</div>
              </div>
              <div>
                <div className="font-mono text-lg font-semibold text-[#38BDF8] tabular-nums">35%</div>
                <div className="text-[#94A3B8] mt-0.5">{t.search.city} / OTM</div>
              </div>
              <div>
                <div className="font-mono text-lg font-semibold text-emerald-400 tabular-nums">40%</div>
                <div className="text-[#94A3B8] mt-0.5">{t.roommates.sleepSchedule}</div>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => navigate('/roommates')}
                className="btn-primary-gradient inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white"
              >
                {t.home.roommateCta}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 relative min-h-[300px] overflow-hidden">
            <SmartImage
              src={LOUNGE_IMG}
              alt="Students studying together in a shared modern lounge"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#121A2B]/60 via-transparent to-transparent" />
          </div>
        </div>
      </section>

      {/* 6. POPULAR UNIVERSITIES & 7. CITIES */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-white mb-6">
              {t.home.universitiesTitle}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(meta?.universities || []).slice(0, 6).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => navigate(`/search?university=${u.slug}`)}
                  className="group glass-card flex items-center justify-between gap-4 rounded-xl px-4 py-3.5 text-left hover:border-[#8B5CF6]/45 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-white">{u.shortName}</div>
                    <div className="text-xs text-[#94A3B8] truncate">{pickText(u.name, lang)}</div>
                  </div>
                  <span className="font-mono text-xs text-[#38BDF8] tabular-nums shrink-0">
                    {u.listingCount}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-white mb-6">
              {t.home.citiesTitle}
            </h2>
            <div className="divide-y divide-slate-400/12 rounded-2xl border border-slate-400/15 bg-[#121A2B]/65">
              {(meta?.cities || []).slice(0, 6).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigate(`/search?city=${c.slug}`)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-white/[0.04] transition-colors"
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium text-white">
                    <MapPin className="h-4 w-4 text-[#A78BFA]" />
                    {pickText(c.name, lang)}
                  </span>
                  <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                    {formatUzs(c.avgMonthlyUzs, lang)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. RECENTLY ADDED */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.home.recentTitle}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/search?sort=newest')}
            className="text-sm font-semibold text-[#A78BFA] hover:text-white transition-colors"
          >
            {t.home.viewAll}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {recent.map((l, i) => (
            <ListingCard key={l.id} listing={l} index={i} />
          ))}
        </div>
      </section>

      {/* 9. TRUST & SAFETY */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-10">
          {t.home.trustTitle}
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            { title: t.home.trust1Title, desc: t.home.trust1Desc, icon: ShieldCheck },
            { title: t.home.trust2Title, desc: t.home.trust2Desc, icon: Lock },
            { title: t.home.trust3Title, desc: t.home.trust3Desc, icon: Building2 },
          ].map(({ title, desc, icon: Icon }) => (
            <div key={title} className="glass-card rounded-2xl p-6 space-y-3">
              <Icon className="h-6 w-6 text-[#38BDF8]" />
              <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. TESTIMONIALS (Demo-labeled) */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-8">
          {t.home.testimonialsTitle}
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {DEMO_TESTIMONIALS[lang].map((item) => (
            <figure key={item.name} className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-5">
              <blockquote className="text-sm leading-relaxed text-[#CBD5E1]">“{item.quote}”</blockquote>
              <figcaption className="border-t border-slate-400/12 pt-4">
                <div className="text-sm font-semibold text-white">{item.name}</div>
                <div className="text-xs text-[#94A3B8] mt-0.5">{item.meta}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 11. FAQ */}
      <section className="gsap-reveal mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-10">
          {t.home.faqTitle}
        </h2>
        <div className="divide-y divide-slate-400/15 rounded-2xl border border-slate-400/15 bg-[#121A2B]/65">
          {FAQ_ITEMS[lang].map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-sm sm:text-base font-semibold text-white hover:text-[#C4B5FD] transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform duration-300 ${
                      open ? 'rotate-180 text-[#A78BFA]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-5 text-sm leading-relaxed text-[#94A3B8]">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 12. CTA BAND */}
      <section className="gsap-reveal mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#8B5CF6]/30 bg-gradient-to-br from-[#1A1638] via-[#121A2B] to-[#0E243B] p-10 sm:p-14 text-center">
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white max-w-2xl mx-auto">
            {t.home.ctaTitle}
          </h2>
          <p className="mt-4 max-w-xl mx-auto text-sm sm:text-base text-[#CBD5E1]">
            {t.home.ctaSub}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/auth?mode=register')}
              className="btn-primary-gradient rounded-xl px-7 py-3.5 text-sm font-semibold text-white"
            >
              {t.nav.register}
            </button>
            <button
              type="button"
              onClick={() => navigate('/search')}
              className="rounded-xl border border-white/20 bg-white/[0.06] px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/[0.12] transition-colors"
            >
              {t.hero.primaryCta}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
