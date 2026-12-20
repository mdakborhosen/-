import { useMemo, useState } from 'react';
import { ArrowLeft, Globe, Search, X } from 'lucide-react';
import { resolveCountryImage } from '../data/countryCatalog';
import { formatBDT, type CountryPackage, type RegionName } from '../types';

interface CountryCostViewProps {
  packages: CountryPackage[];
  onBackHome: () => void;
  onInquireCountry: (countryNameBn: string) => void;
}

type RegionFilter = 'সব দেশ' | RegionName;
const REGION_TABS: RegionFilter[] = ['সব দেশ', 'মধ্যপ্রাচ্য', 'দক্ষিণ-পূর্ব এশিয়া', 'ইউরোপ'];

export function CountryCostView({
  packages,
  onBackHome,
  onInquireCountry,
}: CountryCostViewProps) {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('সব দেশ');
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedPkg, setSelectedPkg] = useState<CountryPackage | null>(null);
  const [downPaymentPercent, setDownPaymentPercent] = useState<number>(30);

  const visiblePackages = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return packages.filter((p) => {
      if (!p.isActive) return false;
      if (regionFilter !== 'সব দেশ' && p.region !== regionFilter) return false;
      if (!q) return true;
      return (
        p.countryNameBn.toLowerCase().includes(q) ||
        p.countryNameEn.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q) ||
        p.jobCategories.toLowerCase().includes(q)
      );
    });
  }, [packages, regionFilter, countrySearch]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 hover:text-[#0F172A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            হোম
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#0F172A] font-medium">দেশের খরচ ও প্যাকেজ</span>
        </div>

        {/* Interactive region segmented tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
          {REGION_TABS.map((tab) => {
            const active = regionFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setRegionFilter(tab)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] text-balance">
            কোন দেশে যেতে কত খরচ — স্বচ্ছ রেট কার্ড
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
            ভিসা ফি, মেডিকেল ও ফিঙ্গার, এয়ার টিকেট এবং সার্ভিস চার্জ আলাদাভাবে উল্লেখ করা আছে। প্রতিটি প্যাকেজের উপর ক্লিক করে বিস্তারিত খরচের বিভাজন ও কিস্তির হিসাব দেখুন।
          </p>
        </div>
        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="দেশ বা কাজের ধরন খুঁজুন..."
            className="w-full h-11 pl-10 pr-9 bg-white border border-slate-300 rounded-lg text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
          />
          {countrySearch && (
            <button
              type="button"
              onClick={() => setCountrySearch('')}
              aria-label="সার্চ মুছুন"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Empty search state */}
      {visiblePackages.length === 0 && (
        <div className="mt-10 bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">
            &ldquo;{countrySearch}&rdquo; অনুযায়ী কোনো প্রকাশিত প্যাকেজ পাওয়া যায়নি।
          </p>
          <button
            type="button"
            onClick={() => onInquireCountry(countrySearch.trim())}
            className="mt-4 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#0D625B] cursor-pointer"
          >
            এই দেশ সম্পর্কে পরামর্শ নিন
          </button>
        </div>
      )}

      {/* Country Grid */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visiblePackages.map((pkg) => {
          const img = resolveCountryImage(pkg.countryCode, pkg.imageUrl);
          return (
            <article
              key={pkg.id}
              onClick={() => setSelectedPkg(pkg)}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col cursor-pointer hover:border-slate-300 transition-colors"
            >
              {/* Visual header: Photo for top destinations, clean typographic panel for others */}
              {img ? (
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={img}
                    alt={`${pkg.countryNameBn} (${pkg.countryNameEn})`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <p className="text-xs text-slate-200">
                      {pkg.region} · {pkg.countryNameEn}
                    </p>
                    <h2 className="font-display text-2xl font-bold mt-0.5">
                      {pkg.countryNameBn}
                    </h2>
                  </div>
                </div>
              ) : (
                <div className="aspect-[4/3] bg-gradient-to-br from-[#0F172A] to-slate-800 p-6 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-slate-300">{pkg.countryCode}</span>
                    <Globe className="w-5 h-5 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-300">
                      {pkg.region} · {pkg.countryNameEn}
                    </p>
                    <h2 className="font-display text-2xl font-bold mt-1">
                      {pkg.countryNameBn}
                    </h2>
                  </div>
                </div>
              )}

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
                    <span className="text-xs text-slate-500">মোট প্যাকেজ খরচ</span>
                    <span className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                      {formatBDT(pkg.totalCost)}
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">সম্ভাব্য বেতন</dt>
                      <dd className="font-medium text-[#0F766E] tabular-nums">{pkg.monthlySalaryRange}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">প্রসেসিং সময়</dt>
                      <dd className="text-[#0F172A]">{pkg.processingTime}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">চুক্তির মেয়াদ</dt>
                      <dd className="text-[#0F172A]">{pkg.contractYears}</dd>
                    </div>
                  </dl>

                  <p className="mt-4 text-xs leading-relaxed text-slate-600 line-clamp-2">
                    কাজের ক্ষেত্র: {pkg.jobCategories}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#0F766E] group-hover:underline">
                    খরচের বিভাজন দেখুন
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInquireCountry(pkg.countryNameBn);
                    }}
                    className="px-3.5 py-1.5 text-xs font-medium text-[#0F172A] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    পরামর্শ নিন
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Itemized Comparison Table */}
      <section className="mt-14 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            সকল দেশের খরচের তুলনামূলক তালিকা
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            সব পরিমাণ বাংলাদেশী টাকায় (BDT) দেখানো হয়েছে; বাজার ও টিকেট মূল্যের ওপর ভিত্তি করে সামান্য পরিবর্তিত হতে পারে।
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
              <tr>
                <th className="py-3 px-5 whitespace-nowrap">দেশ</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">ভিসা ও সত্যায়ন</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">মেডিকেল ও ফিঙ্গার</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">এয়ার টিকেট</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">সার্ভিস চার্জ</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">মোট খরচ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visiblePackages.map((pkg) => (
                <tr
                  key={pkg.id}
                  onClick={() => setSelectedPkg(pkg)}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-[#0F172A]">{pkg.countryNameBn}</p>
                    <p className="text-xs text-slate-500">{pkg.region}</p>
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                    {formatBDT(pkg.visaFee)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                    {formatBDT(pkg.medicalAndFingerFee)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                    {formatBDT(pkg.airTicketFee)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                    {formatBDT(pkg.agencyServiceFee)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                    {formatBDT(pkg.totalCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed Country Cost Drawer/Modal */}
      {selectedPkg && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedPkg(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedPkg.region} · {selectedPkg.countryNameEn}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0F172A] mt-1">
                  {selectedPkg.countryNameBn} — খরচের বিস্তারিত
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                aria-label="বন্ধ করুন"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              <div className="py-3 flex items-center justify-between">
                <dt className="text-slate-600">ভিসা ও দূতাবাস সত্যায়ন</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">{formatBDT(selectedPkg.visaFee)}</dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-slate-600">মেডিকেল, ফিঙ্গার ও বিএমইটি</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">{formatBDT(selectedPkg.medicalAndFingerFee)}</dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-slate-600">এয়ার টিকেট</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">{formatBDT(selectedPkg.airTicketFee)}</dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-slate-600">এজেন্সি সার্ভিস চার্জ</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">{formatBDT(selectedPkg.agencyServiceFee)}</dd>
              </div>
              <div className="py-3.5 flex items-center justify-between bg-slate-50 px-3 rounded-lg mt-2">
                <dt className="font-semibold text-[#0F172A]">সর্বমোট আনুমানিক খরচ</dt>
                <dd className="font-mono text-lg font-bold text-[#0F766E] tabular-nums">
                  {formatBDT(selectedPkg.totalCost)}
                </dd>
              </div>
            </dl>

            {/* Simple Payment Split Estimator */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="advance-slider" className="font-medium text-[#0F172A]">
                  কিস্তির হিসাব (প্রাথমিক জমা: {downPaymentPercent}%)
                </label>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  বাকি {100 - downPaymentPercent}%
                </span>
              </div>
              <input
                id="advance-slider"
                type="range"
                min={10}
                max={60}
                step={5}
                value={downPaymentPercent}
                onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                className="w-full mt-3 accent-[#0F766E]"
              />
              <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500">ফাইল ওপেনিংয়ে জমা</p>
                  <p className="font-mono font-semibold text-[#0F172A] mt-1 tabular-nums">
                    {formatBDT((selectedPkg.totalCost * downPaymentPercent) / 100)}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500">ভিসার পর বাকি প্রদেয়</p>
                  <p className="font-mono font-semibold text-amber-700 mt-1 tabular-nums">
                    {formatBDT(selectedPkg.totalCost - (selectedPkg.totalCost * downPaymentPercent) / 100)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2 text-xs leading-relaxed text-slate-600">
              <p>
                <span className="font-semibold text-[#0F172A]">কাজের ধরন:</span> {selectedPkg.jobCategories}
              </p>
              <p>
                <span className="font-semibold text-[#0F172A]">প্রয়োজনীয় কাগজপত্র:</span> {selectedPkg.requiredDocs}
              </p>
            </div>

            <div className="mt-7 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  const name = selectedPkg.countryNameBn;
                  setSelectedPkg(null);
                  onInquireCountry(name);
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#0D625B] cursor-pointer"
              >
                আবেদনের পরামর্শ নিন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
