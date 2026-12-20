import {
  ArrowLeft,
  Check,
  Printer,
  Search,
  LogOut,
  AlertCircle,
  Clock,
  FileText,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  formatBDT,
  formatFirestoreDate,
  getEffectiveStageProgress,
  getStageDisplayLabel,
  isValidPassportFormat,
  normalizePassportNumber,
  type ClientFile,
  type PaymentRecord,
  type StageUpdate,
} from '../types';

interface ClientDashboardProps {
  initialPassport?: string;
  onBackHome: () => void;
  onViewCountries: () => void;
  onAskAboutFile?: (country: string, passportNo: string) => void;
}

const SAMPLE_PREVIEW_FILE: ClientFile = {
  passportNumber: 'A08942117',
  clientName: 'মোঃ রাশেদুল ইসলাম (নমুনা)',
  destinationCountry: 'সৌদি আরব',
  visaCategory: 'হোটেল ও হসপিটালিটি স্টাফ',
  currentStage: 'ভিসা প্রসেসিং',
  stageIndex: 3,
  medicalStatus: 'ফিট',
  fingerStatus: 'সম্পন্ন',
  policeClearanceStatus: 'সম্পন্ন',
  visaStatus: 'প্রসেসিং',
  bmetStatus: 'অপেক্ষমান',
  totalCost: 420000,
  paidAmount: 270000,
  expectedFlightDate: '১৫ ফেব্রুয়ারি ২০২৭ (সম্ভাব্য)',
  fileRefCode: 'PP-2026-0418',
  lastUpdateNote: 'মেডিকেল ফিট ও পুলিশ ক্লিয়ারেন্স অনুমোদিত। দূতাবাসে ভিসা স্ট্যাম্পিংয়ের জন্য পাসপোর্ট জমা দেওয়া হয়েছে।',
};

const SAMPLE_PREVIEW_PAYMENTS: PaymentRecord[] = [
  {
    id: 'demo-p1',
    receiptNumber: 'RCP-1041',
    amount: 70000,
    paymentMethod: 'ব্যাংক ট্রান্সফার',
    paymentDate: '2026-10-12',
    note: 'ফাইল ওপেনিং ও মেডিকেল বুকিং কিস্তি',
  },
  {
    id: 'demo-p2',
    receiptNumber: 'RCP-1128',
    amount: 120000,
    paymentMethod: 'ব্যাংক ট্রান্সফার',
    paymentDate: '2026-11-04',
    note: 'মেডিকেল ফিট হওয়ার পর ভিসা প্রসেসিং কিস্তি',
  },
  {
    id: 'demo-p3',
    receiptNumber: 'RCP-1195',
    amount: 80000,
    paymentMethod: 'বিকাশ',
    paymentDate: '2026-12-02',
    note: 'দূতাবাস ও ফ্লাইট রিজার্ভেশন অগ্রিম',
  },
];

const SAMPLE_PREVIEW_TIMELINE: StageUpdate[] = [
  {
    id: 'demo-t4',
    stage: 'ভিসা প্রসেসিং',
    message: 'দূতাবাসে ভিসা স্ট্যাম্পিংয়ের জন্য পাসপোর্ট ও ডকুমেন্টস জমা হয়েছে।',
    dateLabel: '2026-12-10',
  },
  {
    id: 'demo-t3',
    stage: 'পুলিশ ক্লিয়ারেন্স',
    message: 'থানা ও জেলা পর্যায়ের পুলিশ ক্লিয়ারেন্স সনদ অফিসে গৃহীত হয়েছে।',
    dateLabel: '2026-11-22',
  },
  {
    id: 'demo-t2',
    stage: 'মেডিকেল ও ফিঙ্গার',
    message: 'GAMCA মেডিকেল রিপোর্ট ফিট এবং বায়োমেট্রিক ফিঙ্গারপ্রিন্ট সম্পন্ন হয়েছে।',
    dateLabel: '2026-10-28',
  },
  {
    id: 'demo-t1',
    stage: 'ফাইল জমা',
    message: 'মূল পাসপোর্ট, এনআইডি ও ছবি যাচাই করে নতুন ফাইল (PP-2026-0418) খোলা হয়েছে।',
    dateLabel: '2026-10-12',
  },
];

const SAMPLE_NO_MEDICAL_FILE: ClientFile = {
  passportNumber: 'E05519820',
  clientName: 'সাজ্জাদ হোসেন (নমুনা — ইন্ডিয়া ট্রানজিট)',
  destinationCountry: 'রোমানিয়া',
  visaCategory: 'ফ্যাক্টরি অপারেটর (ওয়ার্ক পারমিট)',
  currentStage: 'তৃতীয় দেশে গমন ও সাক্ষাৎকার',
  stageIndex: 4,
  transitCountry: 'ইন্ডিয়া',
  medicalStatus: 'প্রযোজ্য নয়',
  fingerStatus: 'প্রযোজ্য নয়',
  policeClearanceStatus: 'সম্পন্ন',
  visaStatus: 'প্রসেসিং',
  bmetStatus: 'অপেক্ষমান',
  totalCost: 780000,
  paidAmount: 350000,
  expectedFlightDate: 'এপ্রিল ২০২৭ (সম্ভাব্য)',
  fileRefCode: 'PP-2026-0529',
  lastUpdateNote: 'ইন্ডিয়ার ভিসা পাওয়া গেছে। রোমানিয়া দূতাবাসে সাক্ষাৎকারের জন্য নয়াদিল্লি গমনের তারিখ নির্ধারিত হয়েছে।',
};

const STORAGE_KEY = 'probash_path_active_passport';

export function ClientDashboard({
  initialPassport = '',
  onBackHome,
  onViewCountries,
  onAskAboutFile,
}: ClientDashboardProps) {
  const [inputPassport, setInputPassport] = useState(initialPassport);
  const [activePassport, setActivePassport] = useState<string>(() => {
    if (initialPassport) return normalizePassportNumber(initialPassport);
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [previewVariant, setPreviewVariant] = useState<'medical' | 'no-medical'>('medical');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [clientFile, setClientFile] = useState<ClientFile | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [timeline, setTimeline] = useState<StageUpdate[]>([]);

  useEffect(() => {
    if (initialPassport) {
      const normalized = normalizePassportNumber(initialPassport);
      setInputPassport(normalized);
      if (isValidPassportFormat(normalized)) {
        setIsPreviewMode(false);
        setActivePassport(normalized);
      }
    }
  }, [initialPassport]);

  useEffect(() => {
    if (isPreviewMode) {
      setClientFile(previewVariant === 'no-medical' ? SAMPLE_NO_MEDICAL_FILE : SAMPLE_PREVIEW_FILE);
      setPayments(SAMPLE_PREVIEW_PAYMENTS);
      setTimeline(SAMPLE_PREVIEW_TIMELINE);
      setLoading(false);
      setNotFound(false);
      setFetchError('');
      return;
    }

    if (!activePassport || !isValidPassportFormat(activePassport)) {
      setClientFile(null);
      setPayments([]);
      setTimeline([]);
      setLoading(false);
      setNotFound(false);
      return;
    }

    setLoading(true);
    setNotFound(false);
    setFetchError('');

    const filePath = `clientFiles/${activePassport}`;
    const fileRef = doc(db, 'clientFiles', activePassport);
    let unsubPayments: (() => void) | null = null;
    let unsubTimeline: (() => void) | null = null;

    const unsubscribeFile = onSnapshot(
      fileRef,
      (snap) => {
        if (!snap.exists()) {
          setClientFile(null);
          setPayments([]);
          setTimeline([]);
          setNotFound(true);
          setLoading(false);
          if (unsubPayments) {
            unsubPayments();
            unsubPayments = null;
          }
          if (unsubTimeline) {
            unsubTimeline();
            unsubTimeline = null;
          }
          return;
        }

        const data = snap.data() as ClientFile;
        setClientFile(data);
        setNotFound(false);
        setLoading(false);
        try {
          localStorage.setItem(STORAGE_KEY, activePassport);
        } catch {
          // ignore storage quota errors
        }

        if (!unsubPayments) {
          const paymentsPath = `${filePath}/payments`;
          const paymentsQuery = query(
            collection(db, 'clientFiles', activePassport, 'payments'),
            orderBy('createdAt', 'desc'),
            limit(50)
          );
          unsubPayments = onSnapshot(
            paymentsQuery,
            (pSnap) => {
              const items: PaymentRecord[] = pSnap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<PaymentRecord, 'id'>),
              }));
              setPayments(items);
            },
            (err) => {
              try {
                handleFirestoreError(err, OperationType.LIST, paymentsPath);
              } catch {
                // Keep main file view accessible even if subcollection fails
              }
            }
          );
        }

        if (!unsubTimeline) {
          const timelinePath = `${filePath}/timeline`;
          const timelineQuery = query(
            collection(db, 'clientFiles', activePassport, 'timeline'),
            orderBy('createdAt', 'desc'),
            limit(50)
          );
          unsubTimeline = onSnapshot(
            timelineQuery,
            (tSnap) => {
              const items: StageUpdate[] = tSnap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<StageUpdate, 'id'>),
              }));
              setTimeline(items);
            },
            (err) => {
              try {
                handleFirestoreError(err, OperationType.LIST, timelinePath);
              } catch {
                // Keep main file view accessible
              }
            }
          );
        }
      },
      (err) => {
        setLoading(false);
        setFetchError('তথ্য লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
        try {
          handleFirestoreError(err, OperationType.GET, filePath);
        } catch {
          // Handled cleanly in UI state
        }
      }
    );

    return () => {
      unsubscribeFile();
      if (unsubPayments) unsubPayments();
      if (unsubTimeline) unsubTimeline();
    };
  }, [activePassport, isPreviewMode, previewVariant]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const normalized = normalizePassportNumber(inputPassport);
    if (!isValidPassportFormat(normalized)) {
      setFormError('সঠিক পাসপোর্ট নম্বর লিখুন (কমপক্ষে ৬টি ইংরেজি অক্ষর বা সংখ্যা, যেমন A01234567)।');
      return;
    }
    setIsPreviewMode(false);
    setInputPassport(normalized);
    setActivePassport(normalized);
  };

  const handleLogoutClient = () => {
    setIsPreviewMode(false);
    setActivePassport('');
    setInputPassport('');
    setClientFile(null);
    setPayments([]);
    setTimeline([]);
    setNotFound(false);
    setFetchError('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleStartPreview = () => {
    setFormError('');
    setFetchError('');
    setNotFound(false);
    setIsPreviewMode(true);
  };

  const totalCost = clientFile?.totalCost ?? 0;
  const paidAmount = clientFile?.paidAmount ?? 0;
  const dueAmount = Math.max(0, totalCost - paidAmount);
  const paymentPercent = totalCost > 0 ? Math.min(100, Math.round((paidAmount / totalCost) * 100)) : 0;

  const progress = clientFile
    ? getEffectiveStageProgress(clientFile)
    : {
        applicableStages: [],
        activeStepIndex: 0,
        totalSteps: 0,
        progressPercent: 0,
        displayCurrentLabel: '',
      };

  const gridColsClass =
    progress.totalSteps <= 5
      ? 'md:grid-cols-5'
      : progress.totalSteps === 6
      ? 'md:grid-cols-3 lg:grid-cols-6'
      : progress.totalSteps === 7
      ? 'md:grid-cols-4 lg:grid-cols-7'
      : 'md:grid-cols-4';

  const checklistRows = clientFile
    ? [
        { label: 'মেডিকেল পরীক্ষা (GAMCA)', value: clientFile.medicalStatus },
        { label: 'বায়োমেট্রিক ফিঙ্গারপ্রিন্ট', value: clientFile.fingerStatus },
        { label: 'পুলিশ ক্লিয়ারেন্স সনদ', value: clientFile.policeClearanceStatus },
        { label: 'ওয়ার্ক ভিসা স্ট্যাম্পিং', value: clientFile.visaStatus },
        { label: 'ম্যানপাওয়ার ও বিএমইটি', value: clientFile.bmetStatus },
      ]
    : [];
  const activeChecklistRows = checklistRows.filter((r) => r.value !== 'প্রযোজ্য নয়');
  const exemptChecklistLabels = checklistRows
    .filter((r) => r.value === 'প্রযোজ্য নয়')
    .map((r) => r.label);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Top breadcrumb / back row */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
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
          <span className="text-[#0F172A] font-medium">ক্লায়েন্ট ড্যাশবোর্ড</span>
        </div>

        {clientFile && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              স্টেটমেন্ট প্রিন্ট
            </button>
            <button
              type="button"
              onClick={handleLogoutClient}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              লগআউট
            </button>
          </div>
        )}
      </div>

      {/* Passport Login Card when no active file */}
      {!clientFile && (
        <div className="max-w-xl mx-auto mt-10 sm:mt-16">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
            <p className="text-xs font-medium text-[#0F766E]">
              পাসপোর্ট নম্বর ভিত্তিক ক্লায়েন্ট লগইন
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2 text-balance">
              আপনার ফাইলের লাইভ আপডেট ও পেমেন্ট হিসাব দেখুন
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              এজেন্সিতে জমা দেওয়া আপনার পাসপোর্ট নম্বরটি লিখুন। সঙ্গে সঙ্গে ফাইলের বর্তমান ধাপ, মোট চুক্তিকৃত খরচ, পরিশোধিত টাকা ও বাকি টাকার বিস্তারিত তথ্য দেখতে পাবেন।
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label htmlFor="passport-login-input" className="block text-sm font-medium text-[#0F172A] mb-2">
                  পাসপোর্ট নম্বর
                </label>
                <div className="relative">
                  <input
                    id="passport-login-input"
                    type="text"
                    value={inputPassport}
                    onChange={(e) => setInputPassport(e.target.value.toUpperCase())}
                    placeholder="যেমন: A01234567"
                    maxLength={20}
                    autoComplete="off"
                    className="w-full h-12 pl-4 pr-12 bg-slate-50 border border-slate-300 rounded-lg font-mono text-base tracking-wider text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                  <Search className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                {formError && (
                  <p className="mt-2 text-xs text-red-700 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#0D625B] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? 'তথ্য খোঁজা হচ্ছে...' : 'ড্যাশবোর্ডে প্রবেশ করুন'}
              </button>
            </form>

            {notFound && (
              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm font-semibold text-amber-900">
                  এই পাসপোর্ট নম্বরে কোনো ফাইল পাওয়া যায়নি
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  আপনার দেওয়া নম্বর (<span className="font-mono font-medium">{activePassport}</span>) ডেটাবেসে নেই। পাসপোর্ট নম্বরটি পুনরায় যাচাই করুন অথবা এজেন্সি অফিসে যোগাযোগ করে ফাইলটি নিবন্ধিত হয়েছে কিনা নিশ্চিত হোন।
                </p>
              </div>
            )}

            {fetchError && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-xs leading-relaxed text-red-800">{fetchError}</p>
              </div>
            )}

            <div className="mt-7 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>ড্যাশবোর্ডটি কেমন দেখায় আগে দেখতে চান?</span>
              <button
                type="button"
                onClick={handleStartPreview}
                className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                নমুনা ড্যাশবোর্ড দেখুন
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-slate-500">
            কোন দেশে যেতে কত খরচ জানতে{' '}
            <button
              type="button"
              onClick={onViewCountries}
              className="text-[#0F172A] underline hover:text-[#0F766E] cursor-pointer"
            >
              দেশের খরচের তালিকা দেখুন
            </button>
          </p>
        </div>
      )}

      {/* Authenticated / Loaded Client Dashboard */}
      {clientFile && (
        <div className="mt-8 space-y-8">
          {isPreviewMode && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              <span>
                আপনি একটি নমুনা ক্লায়েন্ট ড্যাশবোর্ড দেখছেন।
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewVariant('medical')}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    previewVariant === 'medical'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-slate-700 border-amber-300'
                  }`}
                >
                  মেডিকেলসহ (৭ ধাপ)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewVariant('no-medical')}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    previewVariant === 'no-medical'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-slate-700 border-amber-300'
                  }`}
                >
                  রোমানিয়া (ইন্ডিয়া ট্রানজিট)
                </button>
                <button
                  type="button"
                  onClick={handleLogoutClient}
                  className="font-semibold underline hover:text-amber-950 cursor-pointer whitespace-nowrap ml-1"
                >
                  আসল পাসপোর্ট লিখুন
                </button>
              </div>
            </div>
          )}

          {/* Client Identity Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono text-[#0F766E] font-medium">
                  পাসপোর্ট: {clientFile.passportNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>রেফারেন্স: <span className="font-mono">{clientFile.fileRefCode || 'প্রযোজ্য নয়'}</span></span>
                <span aria-hidden="true">·</span>
                <span>সর্বশেষ আপডেট: {formatFirestoreDate(clientFile.updatedAt)}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0F172A] mt-2">
                {clientFile.clientName}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                গন্তব্য: <span className="font-semibold text-[#0F172A]">{clientFile.destinationCountry}</span>
                {clientFile.transitCountry?.trim() ? (
                  <>
                    {' · '}ভিসা ট্রানজিট: <span className="font-semibold text-[#0F766E]">{clientFile.transitCountry.trim()}</span>
                  </>
                ) : null}
                {' · '}কাজের ধরন: {clientFile.visaCategory}
                {' · '}সম্ভাব্য ফ্লাইট: {clientFile.expectedFlightDate || 'নির্ধারিত হয়নি'}
              </p>
            </div>

            <div className="text-left lg:text-right shrink-0">
              <p className="text-xs text-slate-500">বর্তমান ধাপ</p>
              <p className="font-display text-xl font-bold text-[#0F766E] mt-0.5">
                {progress.displayCurrentLabel}
              </p>
              <p className="text-xs text-slate-600 tabular-nums">
                ধাপ {progress.activeStepIndex + 1} / {progress.totalSteps} ({progress.progressPercent}% সম্পন্ন)
              </p>
            </div>
          </div>

          {/* 4-Column Financial & Progress Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">মোট চুক্তিকৃত খরচ</p>
              <p className="font-mono text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
                {formatBDT(totalCost)}
              </p>
              <p className="text-xs text-slate-500 mt-1">সকল প্রসেসিং চার্জসহ</p>
            </div>

            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">পরিশোধিত পেমেন্ট</p>
              <p className="font-mono text-2xl font-semibold text-[#0F766E] mt-2 tabular-nums">
                {formatBDT(paidAmount)}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                মোটের {paymentPercent}% পরিশোধিত
              </p>
            </div>

            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">বাকি টাকার পরিমাণ</p>
              <p
                className={`font-mono text-2xl font-semibold mt-2 tabular-nums ${
                  dueAmount > 0 ? 'text-amber-700' : 'text-[#0F766E]'
                }`}
              >
                {formatBDT(dueAmount)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {dueAmount === 0 ? 'সম্পূর্ণ পরিশোধিত' : 'পরবর্তী কিস্তিতে পরিশোধযোগ্য'}
              </p>
            </div>

            <div className="p-6">
              <p className="text-xs font-medium text-slate-500">পেমেন্ট অগ্রগতি</p>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                  {paymentPercent}%
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {payments.length} টি রসিদ
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F766E] transition-all duration-300"
                  style={{ width: `${paymentPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Latest Note */}
          {clientFile.lastUpdateNote && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <p className="text-xs font-medium text-[#0F766E]">এজেন্সির সর্বশেষ বার্তা</p>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#0F172A]">
                {clientFile.lastUpdateNote}
              </p>
            </div>
          )}

          {/* Dynamic Live Progress Pipeline */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-6 border-b border-slate-200">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  ফাইল প্রক্রিয়াকরণের লাইভ ধাপসমূহ
                </h2>
                {exemptChecklistLabels.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    এই দেশের জন্য প্রযোজ্য নয় (বাদ দেওয়া হয়েছে): {exemptChecklistLabels.join(', ')}
                  </p>
                )}
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                মোট {progress.totalSteps} টি ধাপ · {progress.progressPercent}% সম্পন্ন
              </span>
            </div>

            <div className={`mt-6 grid grid-cols-1 ${gridColsClass} gap-4`}>
              {progress.applicableStages.map((item, idx) => {
                const isDone =
                  idx < progress.activeStepIndex ||
                  (idx === progress.activeStepIndex && item.stage === 'সম্পন্ন');
                const isCurrent =
                  idx === progress.activeStepIndex && item.stage !== 'সম্পন্ন';
                return (
                  <div
                    key={item.stage}
                    className={`flex md:flex-col items-start gap-3 md:gap-2 pb-4 md:pb-0 border-b md:border-b-0 border-slate-100 last:border-b-0 ${
                      !isDone && !isCurrent ? 'opacity-55' : ''
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 border ${
                        isDone
                          ? 'bg-[#0F766E] border-[#0F766E] text-white'
                          : isCurrent
                          ? 'bg-[#0F172A] border-[#0F172A] text-white'
                          : 'bg-white border-slate-300 text-slate-500'
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div>
                      <p
                        className={`text-sm font-semibold leading-snug ${
                          isCurrent ? 'text-[#0F766E]' : 'text-[#0F172A]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed md:hidden lg:block">
                        {isDone
                          ? 'সম্পন্ন হয়েছে'
                          : isCurrent
                          ? item.description
                          : 'অপেক্ষমান'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2-Column Split: Verification Checklist + Timeline */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Document & Clearance Status (only required items shown) */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#0F172A] pb-4 border-b border-slate-200">
                প্রয়োজনীয় কাগজপত্র ও ছাড়পত্র
              </h2>
              <dl className="divide-y divide-slate-100">
                {activeChecklistRows.map((row) => {
                  const positive =
                    row.value === 'ফিট' ||
                    row.value === 'সম্পন্ন' ||
                    row.value === 'ইস্যু হয়েছে';
                  const warning = row.value === 'আনফিট';
                  return (
                    <div key={row.label} className="py-3.5 flex items-center justify-between gap-4">
                      <dt className="text-sm text-slate-600">{row.label}</dt>
                      <dd
                        className={`text-sm font-semibold whitespace-nowrap ${
                          positive
                            ? 'text-[#0F766E]'
                            : warning
                            ? 'text-red-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {row.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>

            {/* Stage Update Timeline */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#0F172A] pb-4 border-b border-slate-200">
                ফাইল আপডেট ইতিহাস
              </h2>
              {timeline.length === 0 ? (
                <div className="py-10 text-center">
                  <Clock className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="mt-3 text-sm text-slate-600">
                    এখনও কোনো বিস্তারিত টাইমলাইন আপডেট যুক্ত করা হয়নি।
                  </p>
                </div>
              ) : (
                <ol className="divide-y divide-slate-100">
                  {timeline.map((item) => (
                    <li key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                      <span className="font-mono text-xs text-slate-500 whitespace-nowrap shrink-0 pt-0.5 tabular-nums">
                        {item.dateLabel}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {getStageDisplayLabel(item.stage, clientFile)}
                        </p>
                        <p className="mt-1 text-sm text-slate-600 leading-relaxed">{item.message}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          {/* Payment History Ledger Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  পেমেন্ট রসিদ ও কিস্তির হিসাব
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  পরিশোধিত প্রতিটি কিস্তির তালিকা ও ডিজিটাল রসিদ নম্বর
                </p>
              </div>
              <div className="text-right text-xs text-slate-600 tabular-nums">
                মোট পরিশোধ: <span className="font-mono font-semibold text-[#0F766E]">{formatBDT(paidAmount)}</span>
                {' · '}বাকি: <span className="font-mono font-semibold text-amber-700">{formatBDT(dueAmount)}</span>
              </div>
            </div>

            {payments.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <FileText className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="mt-3 text-sm text-slate-600">
                  এখনও কোনো পেমেন্ট রসিদ এন্ট্রি করা হয়নি।
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    <tr>
                      <th className="py-3 px-6 whitespace-nowrap">রসিদ নম্বর</th>
                      <th className="py-3 px-6 whitespace-nowrap">তারিখ</th>
                      <th className="py-3 px-6 whitespace-nowrap">মাধ্যম</th>
                      <th className="py-3 px-6">বিবরণ</th>
                      <th className="py-3 px-6 text-right whitespace-nowrap">পরিমাণ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-6 font-mono text-xs font-medium text-[#0F172A] whitespace-nowrap">
                          {p.receiptNumber}
                        </td>
                        <td className="py-3.5 px-6 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {p.paymentDate}
                        </td>
                        <td className="py-3.5 px-6 text-slate-700 whitespace-nowrap">
                          {p.paymentMethod}
                        </td>
                        <td className="py-3.5 px-6 text-slate-600">
                          {p.note || 'কিস্তি জমা'}
                        </td>
                        <td className="py-3.5 px-6 text-right font-mono font-semibold text-[#0F766E] whitespace-nowrap tabular-nums">
                          {formatBDT(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t border-slate-200">
                    <tr>
                      <td colSpan={4} className="py-3.5 px-6 text-right text-sm font-semibold text-[#0F172A]">
                        সর্বমোট পরিশোধিত
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                        {formatBDT(paidAmount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>

          {/* Direct Client Support Bar */}
          {onAskAboutFile && (
            <div className="no-print bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  এই ফাইল বা পেমেন্ট সম্পর্কে কোনো প্রশ্ন আছে?
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  সরাসরি অফিসে কল করুন (<span className="font-mono">+880 1711-000000</span>) অথবা বার্তা পাঠান।
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAskAboutFile(clientFile.destinationCountry, clientFile.passportNumber)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#0D625B] transition-colors cursor-pointer whitespace-nowrap"
              >
                ফাইল নিয়ে প্রশ্ন পাঠান
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
