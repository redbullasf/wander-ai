import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen relative overflow-hidden">
    {/* Background */}
    <div className="absolute inset-0 bg-gradient-to-br from-brand-50 via-white to-orange-50 dark:from-surface-950 dark:via-surface-900 dark:to-surface-950" />
    <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-brand-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
    <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-orange-300/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

    <div className="relative z-10">
    {/* Nav */}
    <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
    <div className="flex items-center gap-2">
    <span className="text-2xl">🧭</span>
    <span className="font-display font-bold text-xl">WanderAI</span>
    </div>
    <div className="flex items-center gap-3">
    <Link href="/login" className="text-sm font-medium hover:text-brand-500 transition">Log in</Link>
    <Link href="/onboarding?mode=start" className="bg-brand-500 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-brand-600 transition shadow-md shadow-brand-500/20">
    Get Started
    </Link>
    </div>
    </nav>

    {/* Hero */}
    <main className="max-w-6xl mx-auto px-6 pt-24 pb-32">
    <div className="max-w-2xl">
    <div className="inline-flex items-center gap-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 px-3 py-1 rounded-full text-xs font-semibold mb-6">
    <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-pulse" />
    AI-Powered Travel Planning
    </div>
    <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
    Every city,<br />
    <span className="text-brand-500">personally yours.</span>
    </h1>
    <p className="text-lg text-surface-800/60 dark:text-surface-200/60 mt-6 max-w-lg leading-relaxed">
    Land in a new city and have a personalised itinerary in minutes. AI-curated spots, one-tap booking, and walking routes — all from one beautiful interface.
    </p>
    <div className="flex flex-wrap gap-3 mt-8">
    <Link href="/onboarding?mode=start" className="bg-brand-500 text-white px-7 py-3.5 rounded-xl text-sm font-semibold hover:bg-brand-600 transition shadow-lg shadow-brand-500/20 inline-flex items-center gap-2">
    Start Planning <span>→</span>
    </Link>
    <Link href="/dashboard" className="bg-surface-100 dark:bg-surface-800 px-7 py-3.5 rounded-xl text-sm font-semibold hover:bg-surface-200 dark:hover:bg-surface-900 transition inline-flex items-center gap-2">
    View Demo
    </Link>
    </div>
    </div>

    {/* Feature cards */}
    <div className="grid sm:grid-cols-3 gap-4 mt-24">
    {[
      { icon: "💬", title: "Chat to Plan", desc: "Tell the AI what you want — it builds your day in seconds." },
      { icon: "🗺️", title: "Interactive Maps", desc: "See every stop on the map with walking routes between them." },
      { icon: "📱", title: "One-Tap Booking", desc: "Book restaurants, museums, and tours without leaving the app." },
    ].map((f) => (
      <div key={f.title} className="bg-white/60 dark:bg-surface-800/60 backdrop-blur-sm p-6 rounded-2xl border border-surface-200/60 dark:border-surface-800">
      <span className="text-3xl">{f.icon}</span>
      <h3 className="font-display font-bold text-lg mt-3">{f.title}</h3>
      <p className="text-sm text-surface-800/50 dark:text-surface-200/50 mt-1">{f.desc}</p>
      </div>
    ))}
    </div>

    {/* Cities */}
    <div className="mt-24 text-center">
    <p className="text-xs font-semibold uppercase tracking-widest text-surface-800/30 dark:text-surface-200/30 mb-4">Launch Cities</p>
    <div className="flex flex-wrap justify-center gap-3">
    {["Barcelona", "Rome", "Lisbon", "Tokyo", "New York"].map((city) => (
      <span key={city} className="bg-surface-100 dark:bg-surface-800 px-4 py-2 rounded-full text-sm font-medium">{city}</span>
    ))}
    </div>
    </div>
    </main>
    </div>
    </div>
  );
}
