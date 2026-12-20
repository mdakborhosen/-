import { ArrowRight, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  AGENCY_SERVICES,
  HERO_IMAGE_PATH,
  resolveCountryImage,
} from '../data/countryCatalog';
import {
  formatBDT,
  isValidPassportFormat,
  normalizePassportNumber,
  type AgencyNotice,
  type AppView,
  type CountryPackage,
} from '../types';

interface HomeViewProps {
  packages: CountryPackage[];
  notices: AgencyNotice[];
  onTrackPassport: (passportNo: string) => void;
  onNavigate: (view: AppView) => void;
  onInquireCountry: (countryNameBn: string) => void;
}

export function HomeView({
  packages,
  notices,
  onTrackPassport,
  onNavigate,
  onInquireCountry,
}: HomeViewProps) {
  const [passportInput, setPassportInput] = useState('');
  const [error, setError] = useState('');

  const featuredCountries = packages.filter((p) => p.isActive).slice(0, 3);
  const activeNotices = notices.filter((n) => n.isActive).slice(0, 4);

  const handleTrackSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const normalized = normalizePassportNumber(passportInput);
    if (!isValidPassportFormat(normalized)) {
      setError('কমপক্ষে ৬টি ইংরেজি অক্ষর বা সংখ্যা দিয়ে সঠিক পাসপোর্ট নম্বর লিখুন।');
      return;
    }
    onTrackPassport(normalized);
  };

  return (
    <div>
      {/* Hero Split — items-stretch 2-col layout with single focal action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left column: Value prop + Passport Tracker Login */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#0F766E]">
              সরকারি অনুমোদিত রিক্রুটিং ও ভিসা প্রসেসিং এজেন্সি
            </p>
            <h1 className="font-display text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.15] tracking-tight text-[#0F172A] mt-3 text-balance">
              পাসপোর্ট নম্বর দিন, ফাইল ও পেমেন্টের হিসাব জানুন মুহূর্তেই
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 max-w-xl">
              মেডিকেল, ভিসা স্ট্যাম্পিং, বিএমইটি ছাড়পত্র এবং আপনার পরিশোধিত ও বাকি টাকার প্রতিটি হিসাব ঘরে বসেই সরাসরি যাচাই করুন।
            </p>

            {/* Primary Passport Login Box */}
            <form
              onSubmit={handleTrackSubmit}
              className="mt-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 max-w-xl"
            >
              <label
                htmlFor="hero-passport"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                ক্লায়েন্ট ড্যাশবোর্ডে প্রবেশ করুন
              </label>
              <div className="mt-3 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    id="hero-passport"
                    type="text"
                    value={passportInput}
                    onChange={(e) => setPassportInput(e.target.value.toUpperCase())}
                    placeholder="পাসপোর্ট নম্বর (যেমন: A01234567)"
                    maxLength={20}
                    autoComplete="off"
                    className="w-full h-12 pl-4 pr-10 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm tracking-wider text-[#0F172A] placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <button
                  type="submit"
                  className="h-12 px-6 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#0D625B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ফাইল দেখুন
                </button>
              </div>
              {error && (
                <p className="mt-2.5 text-xs text-red-700">{error}</p>
              )}
              <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>লাইভ স্ট্যাটাস ট্র্যাকিং</span>
                <span aria-hidden="true">·</span>
                <span>মোট, পরিশোধিত ও বাকি হিসাব</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('client-dashboard')}
                  className="text-[#0F766E] font-medium hover:underline cursor-pointer"
                >
                  নমুনা ড্যাশবোর্ড
                </button>
              </div>
            </form>
          </div>

          {/* Right column: Full-height editorial hero visual */}
          <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-[440px] rounded-xl overflow-hidden bg-slate-200 border border-slate-200">
            <img
              src={HERO_IMAGE_PATH}
              alt="আন্তর্জাতিক বিমানবন্দরের আধুনিক প্রস্থান লাউঞ্জ"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-xs text-slate-200">
                স্বচ্ছ প্রক্রিয়া · ঢাকা ও চট্টগ্রাম অফিস
              </p>
              <p className="font-display text-xl font-semibold mt-1">
                সৌদি আরব, আমিরাত, মালয়েশিয়া ও ইউরোপে বিশ্বস্ত কর্মসংস্থান
              </p>
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip directly below hero split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 divide-x divide-slate-200">
          <div className="p-6">
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
              ৬+
            </p>
            <p className="text-sm text-slate-600 mt-1">প্রধান গন্তব্য দেশ ও প্যাকেজ</p>
          </div>
          <div className="p-6">
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
              ৫–৯ টি
            </p>
            <p className="text-sm text-slate-600 mt-1">দেশভেদে ও ট্রানজিটসহ ধাপ</p>
          </div>
          <div className="p-6">
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F766E] tabular-nums">
              ১০০%
            </p>
            <p className="text-sm text-slate-600 mt-1">রসিদভিত্তিক পেমেন্ট হিসাব</p>
          </div>
          <div className="p-6">
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
              ২৪/৭
            </p>
            <p className="text-sm text-slate-600 mt-1">অনলাইন পাসপোর্ট যাচাই সুবিধা</p>
          </div>
        </div>
      </section>

      {/* Agency Notice Board (live from Firestore when published) */}
      {activeNotices.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-200">
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                এজেন্সি নোটিশ ও জরুরি ঘোষণা
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {activeNotices.length} টি সক্রিয় নোটিশ
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {activeNotices.map((notice) => (
                <article key={notice.id} className="py-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                  <div className="text-xs text-slate-500 whitespace-nowrap shrink-0 sm:w-44">
                    <span className="font-medium text-[#0F766E]">{notice.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{notice.dateLabel}</span>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0F172A]">{notice.title}</h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {notice.body}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Country Costs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              জনপ্রিয় দেশের ভিসা ও যাওয়ার খরচ
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              ভিসা ফি, মেডিকেল, টিকেট ও সার্ভিস চার্জসহ প্রতিটি দেশের আনুমানিক প্যাকেজ রেট।
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('countries')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            সব দেশের খরচ দেখুন
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredCountries.map((pkg) => {
            const img = resolveCountryImage(pkg.countryCode, pkg.imageUrl);
            return (
              <article
                key={pkg.id}
                onClick={() => onNavigate('countries')}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col cursor-pointer hover:border-slate-300 transition-colors"
              >
                {img && (
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    <img
                      src={img}
                      alt={pkg.countryNameBn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 text-white">
                      <p className="text-xs text-slate-200">{pkg.region}</p>
                      <h3 className="font-display text-xl font-bold mt-0.5">
                        {pkg.countryNameBn}
                      </h3>
                    </div>
                  </div>
                )}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
                    <span className="text-xs text-slate-500">মোট আনুমানিক খরচ</span>
                    <span className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                      {formatBDT(pkg.totalCost)}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                    <span>সময়: {pkg.processingTime}</span>
                    <span className="text-[#0F766E] font-medium tabular-nums">
                      বেতন: {pkg.monthlySalaryRange}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Agency Services (Clean editorial numbering) */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              আমাদের এজেন্সির মূল সুবিধাসমূহ
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              পাসপোর্ট জমা থেকে ফ্লাইট পর্যন্ত প্রতিটি ধাপে স্বচ্ছ তথ্য ও নির্ভরযোগ্য সহায়তা।
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {AGENCY_SERVICES.map((svc) => (
              <div key={svc.index} className="space-y-2">
                <p className="font-mono text-xs font-medium text-[#0F766E]">{svc.index}.</p>
                <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                  {svc.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">{svc.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-[#0F172A] text-white rounded-xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
              বিদেশে যাওয়ার সঠিক খরচ ও কাগজপত্র সম্পর্কে নিশ্চিত হতে চান?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              আমাদের অভিজ্ঞ প্রতিনিধির সাথে সরাসরি কথা বলুন অথবা বিনামূল্যে পরামর্শের জন্য অনুরোধ পাঠান।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onInquireCountry(packages[0]?.countryNameBn || 'সৌদি আরব')}
              className="px-6 py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#0D625B] transition-colors cursor-pointer whitespace-nowrap"
            >
              পরামর্শের অনুরোধ করুন
            </button>
            <button
              type="button"
              onClick={() => onNavigate('client-dashboard')}
              className="px-6 py-3 bg-white/10 text-white text-sm font-semibold rounded-lg border border-white/20 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              পাসপোর্ট ট্র্যাক করুন
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
