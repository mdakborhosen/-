import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, MapPin, Phone, Clock, Mail } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AGENCY_SERVICES } from '../data/countryCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { CountryPackage } from '../types';

interface ServicesAndInquiryViewProps {
  packages: CountryPackage[];
  initialCountry?: string;
  onBackHome: () => void;
}

const REQUIRED_DOCS_LIST = [
  'মূল ই-পাসপোর্ট বা এমআরপি পাসপোর্ট (সর্বনিম্ন ৬ মাস মেয়াদ)',
  'জাতীয় পরিচয়পত্র (NID) অথবা জন্ম নিবন্ধন সনদের ফটোকপি',
  'সাদা ব্যাকগ্রাউন্ডে সদ্য তোলা পাসপোর্ট সাইজ রঙিন ছবি (৬ কপি)',
  'জেলা/থানা পর্যায়ের পুলিশ ক্লিয়ারেন্স সনদ',
  'অভিজ্ঞতার সনদ বা ট্রেড টেস্ট সার্টিফিকেট (প্রযোজ্য কাজের জন্য)',
  'নমিনির জাতীয় পরিচয়পত্রের কপি ও জরুরি যোগাযোগের নম্বর',
];

export function ServicesAndInquiryView({
  packages,
  initialCountry = '',
  onBackHome,
}: ServicesAndInquiryViewProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCountry, setPreferredCountry] = useState(
    initialCountry || packages[0]?.countryNameBn || 'সৌদি আরব'
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedMsg = message.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।');
      return;
    }
    if (trimmedPhone.length < 6 || trimmedPhone.length > 25) {
      setErrorMsg('অনুগ্রহ করে একটি সঠিক মোবাইল নম্বর লিখুন।');
      return;
    }

    setSubmitting(true);
    const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const path = `inquiries/${id}`;
    try {
      await setDoc(doc(db, 'inquiries', id), {
        fullName: trimmedName.slice(0, 100),
        phone: trimmedPhone.slice(0, 25),
        preferredCountry: preferredCountry.slice(0, 80),
        message: (trimmedMsg || 'বিস্তারিত পরামর্শ ও খরচের তথ্য জানতে চাই।').slice(0, 500),
        status: 'নতুন',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setFullName('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setErrorMsg('অনুরোধটি পাঠানো যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।');
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        // Shown inline
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex items-center gap-3 text-sm text-slate-600 pb-6 border-b border-slate-200">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          হোম
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#0F172A] font-medium">এজেন্সি সেবাসমূহ ও যোগাযোগ</span>
      </div>

      <div className="mt-8 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] text-balance">
          ফাইল জমা থেকে বিমানবন্দর প্রস্থান পর্যন্ত পূর্ণ সহায়তা
        </h1>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
          প্রতিটি ধাপে লিখিত রসিদ, সরকারি নিয়ম মেনে বিএমইটি প্রক্রিয়াকরণ এবং পাসপোর্ট নম্বর দিয়ে অনলাইনে অগ্রগতি দেখার নিশ্চয়তা।
        </p>
      </div>

      {/* Services numbered grid */}
      <section className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 border-t border-slate-200 pt-10">
        {AGENCY_SERVICES.map((svc) => (
          <div key={svc.index} className="space-y-2.5">
            <p className="font-mono text-sm font-medium text-[#0F766E]">{svc.index}.</p>
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              {svc.title}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">{svc.description}</p>
          </div>
        ))}
      </section>

      {/* Split: Required docs + Inquiry form */}
      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
            <h2 className="font-display text-lg font-semibold text-[#0F172A] pb-4 border-b border-slate-200">
              প্রয়োজনীয় কাগজপত্রের তালিকা
            </h2>
            <ul className="mt-4 divide-y divide-slate-100 text-sm text-slate-700">
              {REQUIRED_DOCS_LIST.map((docItem, idx) => (
                <li key={docItem} className="py-3 flex items-start gap-3">
                  <span className="font-mono text-xs text-slate-400 pt-0.5 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span className="leading-relaxed">{docItem}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              অফিস ঠিকানা ও সময়সূচি
            </h2>
            <div className="space-y-3 text-sm text-slate-600">
              <p className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                <span>বাড়ি ৪২, রোড ১১, বনানী, ঢাকা-১২১৩, বাংলাদেশ</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span className="font-mono tabular-nums">+880 1711-000000</span>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span>info@probashpath.example</span>
              </p>
              <p className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span>শনিবার – বৃহস্পতিবার, সকাল ৯:৩০ – সন্ধ্যা ৬:৩০</span>
              </p>
            </div>
          </div>
        </div>

        {/* Consultation Inquiry Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-9">
          <h2 className="font-display text-2xl font-bold text-[#0F172A]">
            বিনামূল্যে পরামর্শ ও কলের অনুরোধ করুন
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            আপনার পছন্দের দেশ ও মোবাইল নম্বর লিখে পাঠান। আমাদের প্রতিনিধি দ্রুত যোগাযোগ করে খরচ, ভিসা ও সময়সূচি জানিয়ে দেবেন।
          </p>

          {submitted ? (
            <div className="mt-8 p-6 bg-emerald-50 border border-emerald-200 rounded-xl">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#0F766E] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                    আপনার অনুরোধটি সফলভাবে গৃহীত হয়েছে
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    আমাদের এজেন্সি টিম খুব শীঘ্রই আপনার দেওয়া মোবাইল নম্বরে যোগাযোগ করবে।
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-4 text-sm font-semibold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    নতুন অনুরোধ পাঠান
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="inq-name" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                    আপনার নাম
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="পূর্ণ নাম লিখুন"
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-[#0F172A] focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                </div>
                <div>
                  <label htmlFor="inq-phone" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                    মোবাইল নম্বর
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    required
                    maxLength={25}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm text-[#0F172A] focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inq-country" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  কোন দেশে যেতে চান?
                </label>
                <select
                  id="inq-country"
                  value={preferredCountry}
                  onChange={(e) => setPreferredCountry(e.target.value)}
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-[#0F172A] focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.countryNameBn}>
                      {p.countryNameBn} ({p.countryNameEn})
                    </option>
                  ))}
                  <option value="অন্যান্য দেশ">অন্যান্য দেশ</option>
                </select>
              </div>

              <div>
                <label htmlFor="inq-msg" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  বার্তা বা প্রশ্ন (ঐচ্ছিক)
                </label>
                <textarea
                  id="inq-msg"
                  rows={4}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="আপনার কাজের অভিজ্ঞতা, পাসপোর্ট আছে কিনা, বা যেকোনো প্রশ্ন লিখুন..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-[#0F172A] focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 resize-y"
                />
              </div>

              {errorMsg && (
                <p className="text-sm text-red-700">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#0D625B] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'পাঠানো হচ্ছে...' : 'পরামর্শের অনুরোধ পাঠান'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
