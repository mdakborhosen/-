import {
  ArrowLeft,
  Database,
  Download,
  LogOut,
  Plus,
  Search,
  Trash2,
  X,
  CheckCircle2,
  CreditCard,
  History,
  Eye,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_COUNTRY_PACKAGES } from '../data/countryCatalog';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  COMMON_TRANSIT_COUNTRIES,
  formatBDT,
  formatTodayISO,
  getApplicableStages,
  getDefaultStageMessage,
  getDefaultTransitCountry,
  getEffectiveStageProgress,
  isNoMedicalCountry,
  isValidPassportFormat,
  normalizePassportNumber,
  PROCESSING_STAGES,
  type AgencyNotice,
  type BinaryCheckStatus,
  type BmetStatus,
  type ClientFile,
  type ClientPrivateInfo,
  type CountryPackage,
  type Inquiry,
  type InquiryStatus,
  type MedicalStatus,
  type NoticeCategory,
  type PaymentMethod,
  type ProcessingStage,
  type RegionName,
  type VisaStatus,
} from '../types';
import { SearchableCountryInput } from './SearchableCountryInput';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  onBackHome: () => void;
  onOpenClientPreview: (passportNo: string) => void;
  packages: CountryPackage[];
  onRefreshPackages: () => Promise<void>;
  notices: AgencyNotice[];
  onRefreshNotices: () => Promise<void>;
}

type AdminTab = 'clients' | 'packages' | 'notices' | 'inquiries';

export function AdminDashboard({
  user,
  authReady,
  onBackHome,
  onOpenClientPreview,
  packages,
  onRefreshPackages,
  notices,
  onRefreshNotices,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('clients');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState('');

  const [clients, setClients] = useState<ClientFile[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState<'সব ধাপ' | ProcessingStage>('সব ধাপ');
  const [toast, setToast] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Notice composer state
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');
  const [nCategory, setNCategory] = useState<NoticeCategory>('জরুরি নোটিশ');
  const [nDate, setNDate] = useState(formatTodayISO());

  // Create / Edit Client Modal
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingPassport, setEditingPassport] = useState<string | null>(null);
  const [cPassport, setCPassport] = useState('');
  const [cName, setCName] = useState('');
  const [cCountry, setCCountry] = useState('সৌদি আরব');
  const [cCategory, setCCategory] = useState('');
  const [cStage, setCStage] = useState<ProcessingStage>('ফাইল জমা');
  const [cTransitEnabled, setCTransitEnabled] = useState(false);
  const [cTransitCountry, setCTransitCountry] = useState('ইন্ডিয়া');
  const [cMedical, setCMedical] = useState<MedicalStatus>('অপেক্ষমান');
  const [cFinger, setCFinger] = useState<BinaryCheckStatus>('অপেক্ষমান');
  const [cPolice, setCPolice] = useState<BinaryCheckStatus>('অপেক্ষমান');
  const [cVisa, setCVisa] = useState<VisaStatus>('অপেক্ষমান');
  const [cBmet, setCBmet] = useState<BmetStatus>('অপেক্ষমান');
  const [cTotalCost, setCTotalCost] = useState('420000');
  const [cPaidAmount, setCPaidAmount] = useState('0');
  const [cFlightDate, setCFlightDate] = useState('');
  const [cRefCode, setCRefCode] = useState('');
  const [cNote, setCNote] = useState('');
  // Isolated PII fields
  const [cPhone, setCPhone] = useState('');
  const [cEmergency, setCEmergency] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cInternalNotes, setCInternalNotes] = useState('');

  // Add Payment Modal
  const [paymentTarget, setPaymentTarget] = useState<ClientFile | null>(null);
  const [pReceipt, setPReceipt] = useState('');
  const [pAmount, setPAmount] = useState('');
  const [pMethod, setPMethod] = useState<PaymentMethod>('ব্যাংক ট্রান্সফার');
  const [pDate, setPDate] = useState(formatTodayISO());
  const [pNote, setPNote] = useState('');

  // Add Timeline Update Modal
  const [timelineTarget, setTimelineTarget] = useState<ClientFile | null>(null);
  const [tStage, setTStage] = useState<ProcessingStage>('ফাইল জমা');
  const [tDate, setTDate] = useState(formatTodayISO());
  const [tMessage, setTMessage] = useState('');

  // Country Package Editor Modal
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [kCode, setKCode] = useState('');
  const [kNameBn, setKNameBn] = useState('');
  const [kNameEn, setKNameEn] = useState('');
  const [kRegion, setKRegion] = useState<RegionName>('মধ্যপ্রাচ্য');
  const [kJobs, setKJobs] = useState('');
  const [kVisaFee, setKVisaFee] = useState('150000');
  const [kMedFee, setKMedFee] = useState('30000');
  const [kTicketFee, setKTicketFee] = useState('100000');
  const [kServiceFee, setKServiceFee] = useState('90000');
  const [kTime, setKTime] = useState('৪৫–৬০ কর্মদিবস');
  const [kSalary, setKSalary] = useState('৳ ৪৫,০০০ – ৮০,০০০');
  const [kDocs, setKDocs] = useState('');
  const [kContract, setKContract] = useState('২ বছর (নবায়নযোগ্য)');
  const [kActive, setKActive] = useState(true);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  useEffect(() => {
    let active = true;
    async function verifyAdmin() {
      if (!authReady || !user) {
        if (active) setIsAuthorized(false);
        return;
      }
      setCheckingRole(true);
      try {
        if (user.emailVerified && user.email === BOOTSTRAP_ADMIN_EMAIL) {
          if (active) setIsAuthorized(true);
          return;
        }
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        if (active) setIsAuthorized(adminDoc.exists());
      } catch {
        if (active) setIsAuthorized(false);
      } finally {
        if (active) setCheckingRole(false);
      }
    }
    void verifyAdmin();
    return () => {
      active = false;
    };
  }, [user, authReady]);

  const loadAdminData = async () => {
    if (!isAuthorized) return;
    setLoadingData(true);
    try {
      const [clientsSnap, inqSnap] = await Promise.all([
        getDocs(query(collection(db, 'clientFiles'), orderBy('updatedAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(50))),
      ]);
      setClients(clientsSnap.docs.map((d) => d.data() as ClientFile));
      setInquiries(
        inqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Inquiry, 'id'>),
        }))
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'clientFiles');
      } catch {
        showToast('ডেটা লোড করতে সমস্যা হয়েছে।');
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      void loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthorized]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
      setAuthError('গুগল লগইন সম্পন্ন হয়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setClients([]);
    setInquiries([]);
    setIsAuthorized(false);
  };

  const openNewClientModal = () => {
    setEditingPassport(null);
    setCPassport('');
    setCName('');
    setCCountry(packages[0]?.countryNameBn || 'সৌদি আরব');
    setCCategory('');
    setCStage('ফাইল জমা');
    setCTransitEnabled(false);
    setCTransitCountry('ইন্ডিয়া');
    setCMedical('অপেক্ষমান');
    setCFinger('অপেক্ষমান');
    setCPolice('অপেক্ষমান');
    setCVisa('অপেক্ষমান');
    setCBmet('অপেক্ষমান');
    setCTotalCost(String(packages[0]?.totalCost || 420000));
    setCPaidAmount('0');
    setCFlightDate('');
    setCRefCode(`PP-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`);
    setCNote('পাসপোর্ট ও প্রাথমিক কাগজপত্র অফিসে গৃহীত হয়েছে।');
    setCPhone('');
    setCEmergency('');
    setCAddress('');
    setCInternalNotes('');
    setClientModalOpen(true);
  };

  const openEditClientModal = async (file: ClientFile) => {
    setEditingPassport(file.passportNumber);
    setCPassport(file.passportNumber);
    setCName(file.clientName);
    setCCountry(file.destinationCountry);
    setCCategory(file.visaCategory);
    setCStage(file.currentStage);
    const hasTransit = Boolean(file.transitCountry?.trim());
    setCTransitEnabled(hasTransit);
    setCTransitCountry(hasTransit ? file.transitCountry!.trim() : 'ইন্ডিয়া');
    setCMedical(file.medicalStatus);
    setCFinger(file.fingerStatus);
    setCPolice(file.policeClearanceStatus);
    setCVisa(file.visaStatus);
    setCBmet(file.bmetStatus);
    setCTotalCost(String(file.totalCost));
    setCPaidAmount(String(file.paidAmount));
    setCFlightDate(file.expectedFlightDate || '');
    setCRefCode(file.fileRefCode || '');
    setCNote(file.lastUpdateNote || '');
    setCPhone('');
    setCEmergency('');
    setCAddress('');
    setCInternalNotes('');
    setClientModalOpen(true);

    try {
      const privSnap = await getDoc(doc(db, 'clientFiles', file.passportNumber, 'private', 'info'));
      if (privSnap.exists()) {
        const priv = privSnap.data() as ClientPrivateInfo;
        setCPhone(priv.phone || '');
        setCEmergency(priv.emergencyContact || '');
        setCAddress(priv.address || '');
        setCInternalNotes(priv.internalNotes || '');
      }
    } catch {
      // Optional private doc
    }
  };

  const handleSaveClient = async (e: FormEvent) => {
    e.preventDefault();
    const passportNo = normalizePassportNumber(cPassport);
    if (!isValidPassportFormat(passportNo)) {
      showToast('সঠিক পাসপোর্ট নম্বর লিখুন (৬-২০টি ইংরেজি অক্ষর/সংখ্যা)।');
      return;
    }
    const stageIdx = PROCESSING_STAGES.indexOf(cStage);
    const total = Math.max(0, Number(cTotalCost) || 0);
    const paid = Math.max(0, Number(cPaidAmount) || 0);
    const transitValue = cTransitEnabled ? cTransitCountry.trim().slice(0, 60) : '';

    setActionBusy(true);
    const path = `clientFiles/${passportNo}`;
    try {
      const batch = writeBatch(db);
      const fileRef = doc(db, 'clientFiles', passportNo);
      const privRef = doc(db, 'clientFiles', passportNo, 'private', 'info');

      if (!editingPassport) {
        batch.set(fileRef, {
          passportNumber: passportNo,
          clientName: cName.trim().slice(0, 120),
          destinationCountry: cCountry.trim().slice(0, 80),
          visaCategory: (cCategory.trim() || 'সাধারণ কর্মী').slice(0, 100),
          currentStage: cStage,
          stageIndex: stageIdx >= 0 ? stageIdx : 0,
          transitCountry: transitValue,
          medicalStatus: cMedical,
          fingerStatus: cFinger,
          policeClearanceStatus: cPolice,
          visaStatus: cVisa,
          bmetStatus: cBmet,
          totalCost: total,
          paidAmount: paid,
          expectedFlightDate: cFlightDate.trim().slice(0, 40),
          fileRefCode: cRefCode.trim().slice(0, 40),
          lastUpdateNote: cNote.trim().slice(0, 400),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const initUpdateRef = doc(db, 'clientFiles', passportNo, 'timeline', `t_${Date.now()}`);
        batch.set(initUpdateRef, {
          stage: cStage,
          message: (cNote.trim() || 'নতুন ফাইল নিবন্ধন সম্পন্ন হয়েছে।').slice(0, 300),
          dateLabel: formatTodayISO(),
          createdAt: serverTimestamp(),
        });
      } else {
        batch.update(fileRef, {
          clientName: cName.trim().slice(0, 120),
          destinationCountry: cCountry.trim().slice(0, 80),
          visaCategory: (cCategory.trim() || 'সাধারণ কর্মী').slice(0, 100),
          currentStage: cStage,
          stageIndex: stageIdx >= 0 ? stageIdx : 0,
          transitCountry: transitValue,
          medicalStatus: cMedical,
          fingerStatus: cFinger,
          policeClearanceStatus: cPolice,
          visaStatus: cVisa,
          bmetStatus: cBmet,
          totalCost: total,
          paidAmount: paid,
          expectedFlightDate: cFlightDate.trim().slice(0, 40),
          fileRefCode: cRefCode.trim().slice(0, 40),
          lastUpdateNote: cNote.trim().slice(0, 400),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(privRef, {
        phone: cPhone.trim().slice(0, 30),
        emergencyContact: cEmergency.trim().slice(0, 80),
        address: cAddress.trim().slice(0, 250),
        internalNotes: cInternalNotes.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setClientModalOpen(false);
      showToast(editingPassport ? 'ক্লায়েন্ট ফাইল আপডেট হয়েছে।' : 'নতুন ক্লায়েন্ট ফাইল যুক্ত হয়েছে।');
      await loadAdminData();
    } catch (err) {
      try {
        handleFirestoreError(err, editingPassport ? OperationType.UPDATE : OperationType.CREATE, path);
      } catch {
        showToast('ফাইল সংরক্ষণে সমস্যা হয়েছে। তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteClient = async (passportNo: string) => {
    setActionBusy(true);
    try {
      await deleteDoc(doc(db, 'clientFiles', passportNo));
      setClients((prev) => prev.filter((c) => c.passportNumber !== passportNo));
      showToast(`${passportNo} ফাইলটি মুছে ফেলা হয়েছে।`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `clientFiles/${passportNo}`);
      } catch {
        showToast('ফাইলটি মোছা যায়নি।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const openPaymentModal = (file: ClientFile) => {
    setPaymentTarget(file);
    setPReceipt(`RCP-${String(Math.floor(1000 + Math.random() * 9000))}`);
    setPAmount('');
    setPMethod('ব্যাংক ট্রান্সফার');
    setPDate(formatTodayISO());
    setPNote('কিস্তি জমা');
  };

  const handleAddPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!paymentTarget) return;
    const amt = Number(pAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast('০ এর চেয়ে বড় সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }

    setActionBusy(true);
    const passportNo = paymentTarget.passportNumber;
    const paymentId = `pay_${Date.now()}`;
    const newPaid = paymentTarget.paidAmount + amt;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'clientFiles', passportNo, 'payments', paymentId), {
        receiptNumber: (pReceipt.trim() || `RCP-${Date.now().toString().slice(-4)}`).slice(0, 40),
        amount: amt,
        paymentMethod: pMethod,
        paymentDate: pDate.trim().slice(0, 40),
        note: (pNote.trim() || 'কিস্তি জমা').slice(0, 240),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'clientFiles', passportNo), {
        paidAmount: newPaid,
        lastUpdateNote: `${formatBDT(amt)} পেমেন্ট গৃহীত হয়েছে (${pReceipt.trim()}). বর্তমান বাকি: ${formatBDT(Math.max(0, paymentTarget.totalCost - newPaid))}`.slice(0, 400),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setPaymentTarget(null);
      showToast('পেমেন্ট রসিদ যুক্ত হয়েছে ও বাকি হিসাব হালনাগাদ হয়েছে।');
      await loadAdminData();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `clientFiles/${passportNo}/payments/${paymentId}`);
      } catch {
        showToast('পেমেন্ট সংরক্ষণ করা যায়নি।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const openTimelineModal = (file: ClientFile) => {
    setTimelineTarget(file);
    setTStage(file.currentStage);
    setTDate(formatTodayISO());
    setTMessage(getDefaultStageMessage(file.currentStage, file, file.destinationCountry));
  };

  const handleAddTimelineUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!timelineTarget || tMessage.trim().length < 2) {
      showToast('আপডেটের বিবরণ লিখুন।');
      return;
    }

    setActionBusy(true);
    const passportNo = timelineTarget.passportNumber;
    const updateId = `t_${Date.now()}`;
    const idx = PROCESSING_STAGES.indexOf(tStage);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'clientFiles', passportNo, 'timeline', updateId), {
        stage: tStage,
        message: tMessage.trim().slice(0, 300),
        dateLabel: tDate.trim().slice(0, 40),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'clientFiles', passportNo), {
        currentStage: tStage,
        stageIndex: idx >= 0 ? idx : timelineTarget.stageIndex,
        lastUpdateNote: tMessage.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setTimelineTarget(null);
      showToast('ফাইলের লাইভ আপডেট প্রকাশিত হয়েছে।');
      await loadAdminData();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `clientFiles/${passportNo}/timeline/${updateId}`);
      } catch {
        showToast('আপডেট সংরক্ষণে সমস্যা হয়েছে।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const openNewPackageModal = () => {
    setEditingPkgId(null);
    setKCode('');
    setKNameBn('');
    setKNameEn('');
    setKRegion('মধ্যপ্রাচ্য');
    setKJobs('');
    setKVisaFee('150000');
    setKMedFee('30000');
    setKTicketFee('100000');
    setKServiceFee('90000');
    setKTime('৪৫–৬০ কর্মদিবস');
    setKSalary('৳ ৪৫,০০০ – ৮০,০০০');
    setKDocs('মূল পাসপোর্ট, এনআইডি কপি, পাসপোর্ট সাইজ ছবি');
    setKContract('২ বছর (নবায়নযোগ্য)');
    setKActive(true);
    setPkgModalOpen(true);
  };

  const openEditPackageModal = (pkg: CountryPackage) => {
    setEditingPkgId(pkg.id);
    setKCode(pkg.countryCode);
    setKNameBn(pkg.countryNameBn);
    setKNameEn(pkg.countryNameEn);
    setKRegion(pkg.region);
    setKJobs(pkg.jobCategories);
    setKVisaFee(String(pkg.visaFee));
    setKMedFee(String(pkg.medicalAndFingerFee));
    setKTicketFee(String(pkg.airTicketFee));
    setKServiceFee(String(pkg.agencyServiceFee));
    setKTime(pkg.processingTime);
    setKSalary(pkg.monthlySalaryRange);
    setKDocs(pkg.requiredDocs);
    setKContract(pkg.contractYears);
    setKActive(pkg.isActive);
    setPkgModalOpen(true);
  };

  const handleSavePackage = async (e: FormEvent) => {
    e.preventDefault();
    const code = kCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (code.length < 2) {
      showToast('সঠিক কান্ট্রি কোড লিখুন (যেমন: SA, QA, MY)।');
      return;
    }
    const id = editingPkgId || code.toLowerCase() + '-' + Date.now().toString(36);
    const visa = Math.max(0, Number(kVisaFee) || 0);
    const med = Math.max(0, Number(kMedFee) || 0);
    const ticket = Math.max(0, Number(kTicketFee) || 0);
    const service = Math.max(0, Number(kServiceFee) || 0);
    const total = visa + med + ticket + service;

    setActionBusy(true);
    try {
      await setDoc(doc(db, 'countryPackages', id), {
        countryCode: code.slice(0, 10),
        countryNameBn: kNameBn.trim().slice(0, 80),
        countryNameEn: kNameEn.trim().slice(0, 80),
        region: kRegion,
        jobCategories: (kJobs.trim() || 'বিভিন্ন ক্যাটাগরি').slice(0, 200),
        totalCost: total,
        visaFee: visa,
        medicalAndFingerFee: med,
        airTicketFee: ticket,
        agencyServiceFee: service,
        processingTime: kTime.trim().slice(0, 80),
        monthlySalaryRange: kSalary.trim().slice(0, 100),
        requiredDocs: kDocs.trim().slice(0, 300),
        contractYears: kContract.trim().slice(0, 40),
        isActive: kActive,
        updatedAt: serverTimestamp(),
      });
      setPkgModalOpen(false);
      showToast('দেশের প্যাকেজ সংরক্ষিত হয়েছে।');
      await onRefreshPackages();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `countryPackages/${id}`);
      } catch {
        showToast('প্যাকেজ সংরক্ষণ করা যায়নি।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleUpdateInquiryStatus = async (inq: Inquiry, status: InquiryStatus) => {
    try {
      await updateDoc(doc(db, 'inquiries', inq.id), {
        status,
        message: inq.message,
        preferredCountry: inq.preferredCountry,
      });
      setInquiries((prev) =>
        prev.map((item) => (item.id === inq.id ? { ...item, status } : item))
      );
      showToast('অনুরোধের অবস্থা হালনাগাদ হয়েছে।');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inq.id}`);
      } catch {
        showToast('আপডেট করা যায়নি।');
      }
    }
  };

  // Explicit one-click seed (<= 10 docs total) for admin testing
  const handleSeedDemoData = async () => {
    setActionBusy(true);
    try {
      const batch = writeBatch(db);
      // 6 country packages
      for (const pkg of DEFAULT_COUNTRY_PACKAGES) {
        batch.set(doc(db, 'countryPackages', pkg.id), {
          countryCode: pkg.countryCode,
          countryNameBn: pkg.countryNameBn,
          countryNameEn: pkg.countryNameEn,
          region: pkg.region,
          jobCategories: pkg.jobCategories,
          totalCost: pkg.totalCost,
          visaFee: pkg.visaFee,
          medicalAndFingerFee: pkg.medicalAndFingerFee,
          airTicketFee: pkg.airTicketFee,
          agencyServiceFee: pkg.agencyServiceFee,
          processingTime: pkg.processingTime,
          monthlySalaryRange: pkg.monthlySalaryRange,
          requiredDocs: pkg.requiredDocs,
          contractYears: pkg.contractYears,
          isActive: pkg.isActive,
          updatedAt: serverTimestamp(),
        });
      }

      // 3 realistic sample client files (total 9 docs in this batch <= 10!)
      const sampleClients: Array<{
        file: Omit<ClientFile, 'createdAt' | 'updatedAt'>;
        payments: Array<{ id: string; receiptNumber: string; amount: number; paymentMethod: PaymentMethod; paymentDate: string; note: string }>;
        timeline: Array<{ id: string; stage: ProcessingStage; message: string; dateLabel: string }>;
      }> = [
        {
          file: {
            passportNumber: 'A01234567',
            clientName: 'মোঃ তানভীর আহমেদ',
            destinationCountry: 'সৌদি আরব',
            visaCategory: 'হোটেল ও ক্যাটারিং',
            currentStage: 'ভিসা প্রসেসিং',
            stageIndex: 5,
            transitCountry: '',
            medicalStatus: 'ফিট',
            fingerStatus: 'সম্পন্ন',
            policeClearanceStatus: 'সম্পন্ন',
            visaStatus: 'প্রসেসিং',
            bmetStatus: 'অপেক্ষমান',
            totalCost: 420000,
            paidAmount: 260000,
            expectedFlightDate: '২৫ জানুয়ারি ২০২৭',
            fileRefCode: 'PP-2026-101',
            lastUpdateNote: 'মেডিকেল ও পুলিশ ক্লিয়ারেন্স সম্পন্ন। ভিসা স্ট্যাম্পিংয়ের জন্য দূতাবাসে জমা আছে।',
          },
          payments: [
            { id: 'p1', receiptNumber: 'RCP-1011', amount: 100000, paymentMethod: 'ব্যাংক ট্রান্সফার', paymentDate: '2026-10-18', note: 'ফাইল ওপেনিং কিস্তি' },
            { id: 'p2', receiptNumber: 'RCP-1084', amount: 160000, paymentMethod: 'ব্যাংক ট্রান্সফার', paymentDate: '2026-11-21', note: 'মেডিকেল ফিট পরবর্তী কিস্তি' },
          ],
          timeline: [
            { id: 't1', stage: 'ফাইল জমা', message: 'পাসপোর্ট ও প্রাথমিক কাগজপত্র জমা নেওয়া হয়েছে।', dateLabel: '2026-10-18' },
            { id: 't2', stage: 'ভিসা প্রসেসিং', message: 'দূতাবাসে ভিসা স্ট্যাম্পিংয়ের জন্য ফাইল পাঠানো হয়েছে।', dateLabel: '2026-12-08' },
          ],
        },
        {
          file: {
            passportNumber: 'B09876543',
            clientName: 'মোঃ কামরুল হাসান',
            destinationCountry: 'সংযুক্ত আরব আমিরাত',
            visaCategory: 'সিকিউরিটি গার্ড',
            currentStage: 'ম্যানপাওয়ার ও বিএমইটি',
            stageIndex: 6,
            transitCountry: '',
            medicalStatus: 'ফিট',
            fingerStatus: 'সম্পন্ন',
            policeClearanceStatus: 'সম্পন্ন',
            visaStatus: 'ইস্যু হয়েছে',
            bmetStatus: 'প্রসেসিং',
            totalCost: 365000,
            paidAmount: 300000,
            expectedFlightDate: '১০ জানুয়ারি ২০২৭',
            fileRefCode: 'PP-2026-102',
            lastUpdateNote: 'ভিসা ইস্যু হয়েছে। বিএমইটি স্মার্ট কার্ডের জন্য ফিঙ্গার নিবন্ধন চলমান।',
          },
          payments: [
            { id: 'p1', receiptNumber: 'RCP-1022', amount: 120000, paymentMethod: 'নগদ', paymentDate: '2026-09-25', note: 'প্রাথমিক জমা' },
            { id: 'p2', receiptNumber: 'RCP-1140', amount: 180000, paymentMethod: 'ব্যাংক ট্রান্সফার', paymentDate: '2026-11-29', note: 'ভিসা ইস্যু পরবর্তী কিস্তি' },
          ],
          timeline: [
            { id: 't1', stage: 'ম্যানপাওয়ার ও বিএমইটি', message: 'ভিসা পাওয়া গেছে; বিএমইটি ছাড়পত্রের আবেদন জমা হয়েছে।', dateLabel: '2026-12-12' },
          ],
        },
        {
          file: {
            passportNumber: 'C04567891',
            clientName: 'মোঃ শরিফুল ইসলাম',
            destinationCountry: 'মালয়েশিয়া',
            visaCategory: 'ফ্যাক্টরি অপারেটর',
            currentStage: 'মেডিকেল ও ফিঙ্গার',
            stageIndex: 1,
            transitCountry: '',
            medicalStatus: 'অপেক্ষমান',
            fingerStatus: 'অপেক্ষমান',
            policeClearanceStatus: 'অপেক্ষমান',
            visaStatus: 'অপেক্ষমান',
            bmetStatus: 'অপেক্ষমান',
            totalCost: 310000,
            paidAmount: 80000,
            expectedFlightDate: 'মার্চ ২০২৭ (সম্ভাব্য)',
            fileRefCode: 'PP-2026-103',
            lastUpdateNote: 'ফাইল খোলা হয়েছে। আগামী সপ্তাহে মেডিকেল পরীক্ষার স্লিপ প্রদান করা হবে।',
          },
          payments: [
            { id: 'p1', receiptNumber: 'RCP-1178', amount: 80000, paymentMethod: 'বিকাশ', paymentDate: '2026-12-05', note: 'ফাইল ওপেনিং অগ্রিম' },
          ],
          timeline: [
            { id: 't1', stage: 'ফাইল জমা', message: 'মূল পাসপোর্ট ও ছবি অফিসে গৃহীত হয়েছে।', dateLabel: '2026-12-05' },
          ],
        },
      ];

      await batch.commit();

      // Write sample client files + subcollections
      for (const s of sampleClients) {
        const cBatch = writeBatch(db);
        cBatch.set(doc(db, 'clientFiles', s.file.passportNumber), {
          ...s.file,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        for (const pay of s.payments) {
          cBatch.set(doc(db, 'clientFiles', s.file.passportNumber, 'payments', pay.id), {
            receiptNumber: pay.receiptNumber,
            amount: pay.amount,
            paymentMethod: pay.paymentMethod,
            paymentDate: pay.paymentDate,
            note: pay.note,
            createdAt: serverTimestamp(),
          });
        }
        for (const t of s.timeline) {
          cBatch.set(doc(db, 'clientFiles', s.file.passportNumber, 'timeline', t.id), {
            stage: t.stage,
            message: t.message,
            dateLabel: t.dateLabel,
            createdAt: serverTimestamp(),
          });
        }
        await cBatch.commit();
      }

      showToast('নমুনা ডেটা যুক্ত হয়েছে! পাসপোর্ট A01234567, B09876543, C04567891 দিয়ে ক্লায়েন্ট ড্যাশবোর্ড টেস্ট করতে পারেন।');
      await Promise.all([loadAdminData(), onRefreshPackages()]);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'clientFiles');
      } catch {
        showToast('নমুনা ডেটা যুক্ত করা যায়নি।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddNotice = async (e: FormEvent) => {
    e.preventDefault();
    if (nTitle.trim().length < 2 || nBody.trim().length < 2) {
      showToast('নোটিশের শিরোনাম ও বিবরণ লিখুন।');
      return;
    }
    setActionBusy(true);
    const id = `notice_${Date.now()}`;
    try {
      await setDoc(doc(db, 'notices', id), {
        title: nTitle.trim().slice(0, 140),
        body: nBody.trim().slice(0, 600),
        category: nCategory,
        dateLabel: nDate.trim().slice(0, 40) || formatTodayISO(),
        isActive: true,
        createdAt: serverTimestamp(),
      });
      setNTitle('');
      setNBody('');
      showToast('নতুন নোটিশ প্রকাশিত হয়েছে।');
      await onRefreshNotices();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `notices/${id}`);
      } catch {
        showToast('নোটিশ প্রকাশ করা যায়নি।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleNotice = async (n: AgencyNotice) => {
    try {
      await updateDoc(doc(db, 'notices', n.id), {
        title: n.title,
        body: n.body,
        category: n.category,
        dateLabel: n.dateLabel,
        isActive: !n.isActive,
      });
      await onRefreshNotices();
      showToast(n.isActive ? 'নোটিশটি লুকানো হয়েছে।' : 'নোটিশটি সক্রিয় করা হয়েছে।');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `notices/${n.id}`);
      } catch {
        showToast('আপডেট করা যায়নি।');
      }
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notices', id));
      await onRefreshNotices();
      showToast('নোটিশটি মুছে ফেলা হয়েছে।');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `notices/${id}`);
      } catch {
        showToast('মুছে ফেলা যায়নি।');
      }
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Passport',
      'Client Name',
      'Destination',
      'Transit Country',
      'Category',
      'Current Stage',
      'Total Cost (BDT)',
      'Paid (BDT)',
      'Due (BDT)',
      'Flight Date',
    ];
    const rows = filteredClients.map((c) => {
      const prog = getEffectiveStageProgress(c);
      return [
        c.passportNumber,
        c.clientName,
        c.destinationCountry,
        c.transitCountry || '',
        c.visaCategory,
        prog.displayCurrentLabel,
        String(c.totalCost),
        String(c.paidAmount),
        String(Math.max(0, c.totalCost - c.paidAmount)),
        c.expectedFlightDate || '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `probash-path-clients-${formatTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ক্লায়েন্ট তালিকা CSV হিসেবে ডাউনলোড হয়েছে।');
  };

  const filteredClients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return clients.filter((c) => {
      if (stageFilter !== 'সব ধাপ' && c.currentStage !== stageFilter) return false;
      if (!q) return true;
      return (
        c.passportNumber.toLowerCase().includes(q) ||
        c.clientName.toLowerCase().includes(q) ||
        c.destinationCountry.toLowerCase().includes(q) ||
        (c.transitCountry || '').toLowerCase().includes(q)
      );
    });
  }, [clients, searchTerm, stageFilter]);

  const kpis = useMemo(() => {
    const totalContract = clients.reduce((sum, c) => sum + (c.totalCost || 0), 0);
    const totalPaid = clients.reduce((sum, c) => sum + (c.paidAmount || 0), 0);
    const totalDue = clients.reduce((sum, c) => sum + Math.max(0, (c.totalCost || 0) - (c.paidAmount || 0)), 0);
    return {
      count: clients.length,
      totalContract,
      totalPaid,
      totalDue,
    };
  }, [clients]);

  // Sign-in gate
  if (!authReady || checkingRole) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-slate-600">
        অ্যাডমিন সেশন যাচাই করা হচ্ছে...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#0F172A] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          হোমে ফিরুন
        </button>
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            এজেন্সি অ্যাডমিন লগইন
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            ক্লায়েন্টদের পাসপোর্ট ফাইল, পেমেন্ট রসিদ, লাইভ আপডেট ও বিভিন্ন দেশের খরচের প্যাকেজ পরিচালনার জন্য অনুমোদিত Google অ্যাকাউন্ট দিয়ে লগইন করুন।
          </p>
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="mt-6 w-full h-12 bg-[#0F172A] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Google দিয়ে লগইন করুন
          </button>
          {authError && (
            <p className="mt-3 text-xs text-red-700">{authError}</p>
          )}
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-xl font-bold text-[#0F172A]">
            অ্যাক্সেস অনুমতি নেই
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            আপনার অ্যাকাউন্ট (<span className="font-mono text-xs">{user.email}</span>) এজেন্সি অ্যাডমিন হিসেবে নিবন্ধিত নয়। অনুগ্রহ করে অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।
          </p>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              লগআউট করুন
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              হোমে ফিরুন
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            অ্যাডমিন পোর্টাল · {user.email}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1">
            এজেন্সি ম্যানেজমেন্ট কনসোল
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {clients.length === 0 && (
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleSeedDemoData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F766E] bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              নমুনা ডেটা যুক্ত করুন
            </button>
          )}
          <button
            type="button"
            onClick={openNewClientModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F766E] rounded-lg hover:bg-[#0D625B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            নতুন ফাইল
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            লগআউট
          </button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="mt-5 px-4 py-3 bg-[#0F172A] text-white text-sm rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs text-slate-500">মোট নিবন্ধিত ফাইল</p>
          <p className="font-mono text-2xl font-semibold text-[#0F172A] mt-1.5 tabular-nums">
            {kpis.count}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">মোট চুক্তিকৃত মূল্য</p>
          <p className="font-mono text-2xl font-semibold text-[#0F172A] mt-1.5 tabular-nums">
            {formatBDT(kpis.totalContract)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">মোট আদায়কৃত পেমেন্ট</p>
          <p className="font-mono text-2xl font-semibold text-[#0F766E] mt-1.5 tabular-nums">
            {formatBDT(kpis.totalPaid)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">মোট বাকি পাওনা</p>
          <p className="font-mono text-2xl font-semibold text-amber-700 mt-1.5 tabular-nums">
            {formatBDT(kpis.totalDue)}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="mt-8 flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full w-fit">
        {(
          [
            { key: 'clients', label: `ক্লায়েন্ট ফাইল (${clients.length})` },
            { key: 'packages', label: `দেশের প্যাকেজ (${packages.length})` },
            { key: 'notices', label: `নোটিশ বোর্ড (${notices.length})` },
            { key: 'inquiries', label: `পরামর্শ অনুরোধ (${inquiries.length})` },
          ] as { key: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.key
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Clients */}
      {activeTab === 'clients' && (
        <section className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="পাসপোর্ট, নাম বা দেশ খুঁজুন..."
                  className="w-full h-10 pl-10 pr-3.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:bg-white focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value as 'সব ধাপ' | ProcessingStage)}
                className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-700 focus:bg-white focus:border-[#0F766E] focus:outline-none"
              >
                <option value="সব ধাপ">সব ধাপ</option>
                {PROCESSING_STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 tabular-nums">
                ফাইল: {filteredClients.length}
              </span>
              {filteredClients.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV ডাউনলোড
                </button>
              )}
            </div>
          </div>

          {loadingData ? (
            <div className="p-10 text-center text-sm text-slate-500">তথ্য লোড হচ্ছে...</div>
          ) : filteredClients.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-slate-600">এখনও কোনো ক্লায়েন্ট ফাইল যুক্ত করা হয়নি।</p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={openNewClientModal}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] rounded-lg hover:bg-[#0D625B] cursor-pointer"
                >
                  প্রথম ফাইল যুক্ত করুন
                </button>
                <button
                  type="button"
                  onClick={handleSeedDemoData}
                  disabled={actionBusy}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  নমুনা ডেটা লোড করুন
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <tr>
                    <th className="py-3 px-5 whitespace-nowrap">পাসপোর্ট</th>
                    <th className="py-3 px-5 whitespace-nowrap">ক্লায়েন্ট ও দেশ</th>
                    <th className="py-3 px-5 whitespace-nowrap">বর্তমান ধাপ</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">মোট খরচ</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">পরিশোধ</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">বাকি</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClients.map((c) => {
                    const due = Math.max(0, c.totalCost - c.paidAmount);
                    return (
                      <tr key={c.passportNumber} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                          {c.passportNumber}
                        </td>
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-[#0F172A]">{c.clientName}</p>
                          <p className="text-xs text-slate-500">
                            {c.destinationCountry}
                            {c.transitCountry ? ` (${c.transitCountry})` : ''} · {c.visaCategory}
                          </p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-700 whitespace-nowrap">
                          {(() => {
                            const prog = getEffectiveStageProgress(c);
                            return (
                              <div>
                                <p className="font-medium text-[#0F172A]">{prog.displayCurrentLabel}</p>
                                <p className="text-[11px] text-slate-500 tabular-nums">
                                  ধাপ {prog.activeStepIndex + 1} / {prog.totalSteps}
                                </p>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                          {formatBDT(c.totalCost)}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono text-[#0F766E] tabular-nums whitespace-nowrap">
                          {formatBDT(c.paidAmount)}
                        </td>
                        <td className={`py-3.5 px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${due > 0 ? 'text-amber-700' : 'text-[#0F766E]'}`}>
                          {formatBDT(due)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openPaymentModal(c)}
                              title="পেমেন্ট যুক্ত করুন"
                              className="p-1.5 text-slate-600 hover:text-[#0F766E] hover:bg-slate-100 rounded-md cursor-pointer"
                            >
                              <CreditCard className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openTimelineModal(c)}
                              title="আপডেট পোস্ট করুন"
                              className="p-1.5 text-slate-600 hover:text-[#0F766E] hover:bg-slate-100 rounded-md cursor-pointer"
                            >
                              <History className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenClientPreview(c.passportNumber)}
                              title="ক্লায়েন্ট ভিউ দেখুন"
                              className="p-1.5 text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 rounded-md cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditClientModal(c)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                            >
                              এডিট
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClient(c.passportNumber)}
                              title="মুছে ফেলুন"
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Country Packages */}
      {activeTab === 'packages' && (
        <section className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              প্রকাশিত দেশের খরচের প্যাকেজ
            </h2>
            <button
              type="button"
              onClick={openNewPackageModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              নতুন দেশ
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <tr>
                  <th className="py-3 px-5">দেশ</th>
                  <th className="py-3 px-5">অঞ্চল</th>
                  <th className="py-3 px-5 text-right">মোট খরচ</th>
                  <th className="py-3 px-5">প্রসেসিং সময়</th>
                  <th className="py-3 px-5">অবস্থা</th>
                  <th className="py-3 px-5 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {packages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-[#0F172A]">{pkg.countryNameBn}</p>
                      <p className="text-xs text-slate-500">{pkg.countryNameEn}</p>
                    </td>
                    <td className="py-3.5 px-5 text-slate-600">{pkg.region}</td>
                    <td className="py-3.5 px-5 text-right font-mono font-semibold text-[#0F172A] tabular-nums">
                      {formatBDT(pkg.totalCost)}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600">{pkg.processingTime}</td>
                    <td className="py-3.5 px-5 text-xs font-medium text-[#0F766E]">
                      {pkg.isActive ? 'সক্রিয়' : 'বন্ধ'}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditPackageModal(pkg)}
                        className="px-3 py-1 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        এডিট
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Inquiries */}
      {activeTab === 'inquiries' && (
        <section className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {inquiries.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-600">
              এখনও কোনো পরামর্শের অনুরোধ জমা পড়েনি।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <tr>
                    <th className="py-3 px-5">নাম ও ফোন</th>
                    <th className="py-3 px-5">পছন্দের দেশ</th>
                    <th className="py-3 px-5">বার্তা</th>
                    <th className="py-3 px-5">অবস্থা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <p className="font-medium text-[#0F172A]">{inq.fullName}</p>
                        <p className="font-mono text-xs text-slate-500">{inq.phone}</p>
                      </td>
                      <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                        {inq.preferredCountry}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 max-w-md">{inq.message}</td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            handleUpdateInquiryStatus(inq, e.target.value as InquiryStatus)
                          }
                          className="h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F766E]"
                        >
                          <option value="নতুন">নতুন</option>
                          <option value="যোগাযোগ করা হয়েছে">যোগাযোগ করা হয়েছে</option>
                          <option value="বন্ধ">বন্ধ</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB: Notices */}
      {activeTab === 'notices' && (
        <section className="mt-6 space-y-6">
          <form onSubmit={handleAddNotice} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              নতুন জরুরি নোটিশ বা ঘোষণা প্রকাশ করুন
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                maxLength={140}
                value={nTitle}
                onChange={(e) => setNTitle(e.target.value)}
                placeholder="নোটিশের শিরোনাম"
                className="sm:col-span-2 h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={nCategory}
                onChange={(e) => setNCategory(e.target.value as NoticeCategory)}
                className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
              >
                <option value="জরুরি নোটিশ">জরুরি নোটিশ</option>
                <option value="ভিসা সংবাদ">ভিসা সংবাদ</option>
                <option value="ফ্লাইট আপডেট">ফ্লাইট আপডেট</option>
                <option value="সাধারণ ঘোষণা">সাধারণ ঘোষণা</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <textarea
                required
                rows={2}
                maxLength={600}
                value={nBody}
                onChange={(e) => setNBody(e.target.value)}
                placeholder="বিস্তারিত ঘোষণা লিখুন..."
                className="sm:col-span-3 p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
              />
              <div className="flex flex-col justify-between gap-2">
                <input
                  type="date"
                  value={nDate}
                  onChange={(e) => setNDate(e.target.value)}
                  className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs"
                />
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="h-10 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#0D625B] disabled:opacity-60 cursor-pointer"
                >
                  প্রকাশ করুন
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {notices.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-600">
                এখনও কোনো নোটিশ প্রকাশ করা হয়নি।
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notices.map((n) => (
                  <div key={n.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500">
                        <span className="font-medium text-[#0F766E]">{n.category}</span>
                        {' · '}
                        <span className="font-mono tabular-nums">{n.dateLabel}</span>
                        {' · '}
                        {n.isActive ? 'প্রকাশিত' : 'লুকানো'}
                      </p>
                      <h3 className="text-sm font-semibold text-[#0F172A] mt-1">{n.title}</h3>
                      <p className="text-xs text-slate-600 mt-1">{n.body}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleNotice(n)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                      >
                        {n.isActive ? 'লুকান' : 'প্রকাশ করুন'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteNotice(n.id)}
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Modal: Create/Edit Client File */}
      {clientModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setClientModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                {editingPassport ? `ফাইল আপডেট (${editingPassport})` : 'নতুন ক্লায়েন্ট ফাইল যুক্ত করুন'}
              </h2>
              <button
                type="button"
                onClick={() => setClientModalOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">পাসপোর্ট নম্বর</label>
                  <input
                    required
                    disabled={Boolean(editingPassport)}
                    value={cPassport}
                    onChange={(e) => setCPassport(e.target.value.toUpperCase())}
                    placeholder="A01234567"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ক্লায়েন্টের নাম</label>
                  <input
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="পূর্ণ নাম"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="admin-client-country" className="block text-xs font-medium text-slate-700 mb-1">
                    গন্তব্য দেশ (সার্চ বা সরাসরি লিখুন)
                  </label>
                  <SearchableCountryInput
                    id="admin-client-country"
                    required
                    value={cCountry}
                    onChange={(nextCountry) => {
                      setCCountry(nextCountry);
                      const matchedPkg = packages.find(
                        (p) =>
                          p.countryNameBn.toLowerCase() === nextCountry.trim().toLowerCase() ||
                          p.countryNameEn.toLowerCase() === nextCountry.trim().toLowerCase()
                      );
                      if (!editingPassport && matchedPkg) {
                        setCTotalCost(String(matchedPkg.totalCost));
                      }
                      if (isNoMedicalCountry(nextCountry)) {
                        setCMedical('প্রযোজ্য নয়');
                        setCFinger('প্রযোজ্য নয়');
                        if (cStage === 'মেডিকেল ও ফিঙ্গার') {
                          setCStage('ফাইল জমা');
                        }
                      }
                      const defaultTransit = getDefaultTransitCountry(nextCountry);
                      if (!editingPassport && defaultTransit) {
                        setCTransitEnabled(true);
                        setCTransitCountry(defaultTransit);
                      }
                    }}
                    options={packages.map((p) => ({
                      nameBn: p.countryNameBn,
                      nameEn: p.countryNameEn,
                      region: p.region,
                      noMedicalByDefault: isNoMedicalCountry(p.countryNameBn),
                      defaultTransitCountry: getDefaultTransitCountry(p.countryNameBn) || undefined,
                    }))}
                    placeholder="দেশ খুঁজুন বা লিখুন..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">কাজের ধরন / ভিসা</label>
                  <input
                    required
                    value={cCategory}
                    onChange={(e) => setCCategory(e.target.value)}
                    placeholder="যেমন: হোটেল স্টাফ"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">বর্তমান ধাপ</label>
                  <select
                    value={cStage}
                    onChange={(e) => {
                      const nextStage = e.target.value as ProcessingStage;
                      setCStage(nextStage);
                      setCNote(
                        getDefaultStageMessage(
                          nextStage,
                          {
                            medicalStatus: cMedical,
                            fingerStatus: cFinger,
                            policeClearanceStatus: cPolice,
                            visaStatus: cVisa,
                            bmetStatus: cBmet,
                            transitCountry: cTransitEnabled ? cTransitCountry : '',
                          },
                          cCountry
                        )
                      );
                    }}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  >
                    {getApplicableStages({
                      medicalStatus: cMedical,
                      fingerStatus: cFinger,
                      policeClearanceStatus: cPolice,
                      transitCountry: cTransitEnabled ? cTransitCountry : '',
                    }).map((st) => (
                      <option key={st.stage} value={st.stage}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">সম্ভাব্য ফ্লাইটের তারিখ</label>
                  <input
                    value={cFlightDate}
                    onChange={(e) => setCFlightDate(e.target.value)}
                    placeholder="যেমন: ১৫ ফেব্রুয়ারি ২০২৭"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">মোট খরচ (টাকা)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={cTotalCost}
                    onChange={(e) => setCTotalCost(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">পরিশোধিত টাকা</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={cPaidAmount}
                    onChange={(e) => setCPaidAmount(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </div>
              </div>

              {/* Required steps quick toggles */}
              <div className="pt-2 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <p className="text-xs font-semibold text-slate-700">
                    এই দেশের জন্য প্রয়োজনীয় ধাপসমূহ (টিক তুলে দিলে ধাপ কমে যাবে)
                  </p>
                  <span className="text-[11px] text-[#0F766E] font-medium tabular-nums">
                    মোট ধাপ:{' '}
                    {
                      getApplicableStages({
                        medicalStatus: cMedical,
                        fingerStatus: cFinger,
                        policeClearanceStatus: cPolice,
                        transitCountry: cTransitEnabled ? cTransitCountry : '',
                      }).length
                    }
                    টি
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cMedical !== 'প্রযোজ্য নয়'}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const nextMed: MedicalStatus = checked ? 'অপেক্ষমান' : 'প্রযোজ্য নয়';
                        setCMedical(nextMed);
                        if (!checked && cFinger === 'প্রযোজ্য নয়' && cStage === 'মেডিকেল ও ফিঙ্গার') {
                          setCStage('ফাইল জমা');
                        }
                      }}
                      className="accent-[#0F766E]"
                    />
                    মেডিকেল পরীক্ষা
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cFinger !== 'প্রযোজ্য নয়'}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const nextFinger: BinaryCheckStatus = checked ? 'অপেক্ষমান' : 'প্রযোজ্য নয়';
                        setCFinger(nextFinger);
                        if (!checked && cMedical === 'প্রযোজ্য নয়' && cStage === 'মেডিকেল ও ফিঙ্গার') {
                          setCStage('ফাইল জমা');
                        }
                      }}
                      className="accent-[#0F766E]"
                    />
                    বায়োমেট্রিক ফিঙ্গারপ্রিন্ট
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cPolice !== 'প্রযোজ্য নয়'}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const nextPolice: BinaryCheckStatus = checked ? 'অপেক্ষমান' : 'প্রযোজ্য নয়';
                        setCPolice(nextPolice);
                        if (!checked && cStage === 'পুলিশ ক্লিয়ারেন্স') {
                          setCStage('ভিসা প্রসেসিং');
                        }
                      }}
                      className="accent-[#0F766E]"
                    />
                    পুলিশ ক্লিয়ারেন্স
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[#0F766E]">
                    <input
                      type="checkbox"
                      checked={cTransitEnabled}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setCTransitEnabled(checked);
                        if (checked && !cTransitCountry.trim()) {
                          setCTransitCountry('ইন্ডিয়া');
                        }
                        if (
                          !checked &&
                          (cStage === 'তৃতীয় দেশের ভিসা গ্রহণ' || cStage === 'তৃতীয় দেশে গমন ও সাক্ষাৎকার')
                        ) {
                          setCStage('ভিসা প্রসেসিং');
                        }
                      }}
                      className="accent-[#0F766E]"
                    />
                    অন্য দেশে যেতে হবে (যেমন: ইন্ডিয়া)
                  </label>
                </div>

                {cTransitEnabled && (
                  <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <label htmlFor="admin-transit-country" className="block text-xs font-medium text-[#0F172A] mb-1.5">
                      কোন দেশে যেতে হবে? (ধাপে স্বয়ংক্রিয়ভাবে যুক্ত হবে: &ldquo;{cTransitCountry.trim() || 'তৃতীয় দেশ'} ভিসা গ্রহণ&rdquo; ও &ldquo;{cTransitCountry.trim() || 'তৃতীয় দেশ'} গমন ও সাক্ষাৎকার&rdquo;)
                    </label>
                    <SearchableCountryInput
                      id="admin-transit-country"
                      value={cTransitCountry}
                      onChange={setCTransitCountry}
                      options={COMMON_TRANSIT_COUNTRIES}
                      includeCommonCountries={false}
                      placeholder="যেমন: ইন্ডিয়া, নেপাল, থাইল্যান্ড..."
                    />
                  </div>
                )}
              </div>

              {/* Status selects */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">মেডিকেল</label>
                  <select value={cMedical} onChange={(e) => setCMedical(e.target.value as MedicalStatus)} className="w-full h-9 px-2 bg-slate-50 border border-slate-300 rounded-md text-xs">
                    <option value="অপেক্ষমান">অপেক্ষমান</option>
                    <option value="ফিট">ফিট</option>
                    <option value="আনফিট">আনফিট</option>
                    <option value="প্রযোজ্য নয়">প্রযোজ্য নয়</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ফিঙ্গার</label>
                  <select value={cFinger} onChange={(e) => setCFinger(e.target.value as BinaryCheckStatus)} className="w-full h-9 px-2 bg-slate-50 border border-slate-300 rounded-md text-xs">
                    <option value="অপেক্ষমান">অপেক্ষমান</option>
                    <option value="সম্পন্ন">সম্পন্ন</option>
                    <option value="প্রযোজ্য নয়">প্রযোজ্য নয়</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">পুলিশ</label>
                  <select value={cPolice} onChange={(e) => setCPolice(e.target.value as BinaryCheckStatus)} className="w-full h-9 px-2 bg-slate-50 border border-slate-300 rounded-md text-xs">
                    <option value="অপেক্ষমান">অপেক্ষমান</option>
                    <option value="সম্পন্ন">সম্পন্ন</option>
                    <option value="প্রযোজ্য নয়">প্রযোজ্য নয়</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ভিসা</label>
                  <select value={cVisa} onChange={(e) => setCVisa(e.target.value as VisaStatus)} className="w-full h-9 px-2 bg-slate-50 border border-slate-300 rounded-md text-xs">
                    <option value="অপেক্ষমান">অপেক্ষমান</option>
                    <option value="প্রসেসিং">প্রসেসিং</option>
                    <option value="ইস্যু হয়েছে">ইস্যু হয়েছে</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">বিএমইটি</label>
                  <select value={cBmet} onChange={(e) => setCBmet(e.target.value as BmetStatus)} className="w-full h-9 px-2 bg-slate-50 border border-slate-300 rounded-md text-xs">
                    <option value="অপেক্ষমান">অপেক্ষমান</option>
                    <option value="প্রসেসিং">প্রসেসিং</option>
                    <option value="সম্পন্ন">সম্পন্ন</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">সর্বশেষ পাবলিক আপডেট নোট (ক্লায়েন্ট দেখবে)</label>
                <textarea
                  rows={2}
                  value={cNote}
                  onChange={(e) => setCNote(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              {/* Isolated Admin-Only PII */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <p className="text-xs font-semibold text-slate-500">গোপন তথ্য (শুধুমাত্র অ্যাডমিন দেখতে পারবে)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="মোবাইল নম্বর" className="h-9 px-3 bg-slate-50 border border-slate-300 rounded-md text-xs" />
                  <input value={cEmergency} onChange={(e) => setCEmergency(e.target.value)} placeholder="জরুরি যোগাযোগ" className="h-9 px-3 bg-slate-50 border border-slate-300 rounded-md text-xs" />
                  <input value={cAddress} onChange={(e) => setCAddress(e.target.value)} placeholder="ঠিকানা" className="h-9 px-3 bg-slate-50 border border-slate-300 rounded-md text-xs" />
                  <input value={cRefCode} onChange={(e) => setCRefCode(e.target.value)} placeholder="রেফারেন্স কোড" className="h-9 px-3 bg-slate-50 border border-slate-300 rounded-md font-mono text-xs" />
                </div>
                <input value={cInternalNotes} onChange={(e) => setCInternalNotes(e.target.value)} placeholder="অফিসের অভ্যন্তরীণ নোট" className="w-full h-9 px-3 bg-slate-50 border border-slate-300 rounded-md text-xs" />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setClientModalOpen(false)} className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg cursor-pointer">
                  বাতিল
                </button>
                <button type="submit" disabled={actionBusy} className="px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#0D625B] disabled:opacity-60 cursor-pointer">
                  {actionBusy ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Record Payment Receipt */}
      {paymentTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setPaymentTarget(null)}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              নতুন পেমেন্ট রসিদ যুক্ত করুন
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {paymentTarget.clientName} ({paymentTarget.passportNumber}) · বর্তমান বাকি:{' '}
              <span className="font-mono font-semibold text-amber-700">
                {formatBDT(Math.max(0, paymentTarget.totalCost - paymentTarget.paidAmount))}
              </span>
            </p>
            <form onSubmit={handleAddPayment} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">রসিদ নম্বর</label>
                  <input required value={pReceipt} onChange={(e) => setPReceipt(e.target.value)} className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">তারিখ</label>
                  <input required type="date" value={pDate} onChange={(e) => setPDate(e.target.value)} className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">টাকার পরিমাণ (BDT)</label>
                <input required type="number" min={1} value={pAmount} onChange={(e) => setPAmount(e.target.value)} placeholder="50000" className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">পেমেন্ট মাধ্যম</label>
                <select value={pMethod} onChange={(e) => setPMethod(e.target.value as PaymentMethod)} className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm">
                  <option value="ব্যাংক ট্রান্সফার">ব্যাংক ট্রান্সফার</option>
                  <option value="নগদ">নগদ</option>
                  <option value="বিকাশ">বিকাশ</option>
                  <option value="নগদ (এমএফএস)">নগদ (এমএফএস)</option>
                  <option value="চেক">চেক</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">বিবরণ</label>
                <input value={pNote} onChange={(e) => setPNote(e.target.value)} className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div className="pt-2 flex justify-end gap-2.5">
                <button type="button" onClick={() => setPaymentTarget(null)} className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg cursor-pointer">বাতিল</button>
                <button type="submit" disabled={actionBusy} className="px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer">রসিদ যোগ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Post Timeline Update */}
      {timelineTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setTimelineTarget(null)}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              লাইভ আপডেট পোস্ট করুন
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {timelineTarget.clientName} ({timelineTarget.passportNumber})
            </p>
            <form onSubmit={handleAddTimelineUpdate} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs text-slate-600 mb-1">নতুন ধাপ</label>
                <select
                  value={tStage}
                  onChange={(e) => {
                    const nextStage = e.target.value as ProcessingStage;
                    setTStage(nextStage);
                    setTMessage(
                      getDefaultStageMessage(
                        nextStage,
                        timelineTarget,
                        timelineTarget.destinationCountry
                      )
                    );
                  }}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                >
                  {getApplicableStages(timelineTarget).map((st) => (
                    <option key={st.stage} value={st.stage}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">তারিখ</label>
                <input required type="date" value={tDate} onChange={(e) => setTDate(e.target.value)} className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">আপডেট বার্তা</label>
                <textarea required rows={3} value={tMessage} onChange={(e) => setTMessage(e.target.value)} placeholder="ধাপ অনুযায়ী বার্তা স্বয়ংক্রিয়ভাবে যুক্ত হবে..." className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm leading-relaxed" />
                <p className="mt-1 text-[11px] text-slate-500">
                  ধাপ পরিবর্তন করলে বার্তাটি স্বয়ংক্রিয়ভাবে সেট হবে; প্রয়োজনে নিজে এডিট করতে পারবেন।
                </p>
              </div>
              <div className="pt-2 flex justify-end gap-2.5">
                <button type="button" onClick={() => setTimelineTarget(null)} className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg cursor-pointer">বাতিল</button>
                <button type="submit" disabled={actionBusy} className="px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer">প্রকাশ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Country Package Editor */}
      {pkgModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setPkgModalOpen(false)}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              {editingPkgId ? 'প্যাকেজ আপডেট করুন' : 'নতুন দেশের প্যাকেজ যুক্ত করুন'}
            </h2>
            <form onSubmit={handleSavePackage} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <input required value={kCode} onChange={(e) => setKCode(e.target.value.toUpperCase())} placeholder="কোড (যেমন: KW)" className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
                <select value={kRegion} onChange={(e) => setKRegion(e.target.value as RegionName)} className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm">
                  <option value="মধ্যপ্রাচ্য">মধ্যপ্রাচ্য</option>
                  <option value="দক্ষিণ-পূর্ব এশিয়া">দক্ষিণ-পূর্ব এশিয়া</option>
                  <option value="ইউরোপ">ইউরোপ</option>
                </select>
                <input required value={kNameBn} onChange={(e) => setKNameBn(e.target.value)} placeholder="দেশের নাম (বাংলা)" className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
                <input required value={kNameEn} onChange={(e) => setKNameEn(e.target.value)} placeholder="Country (English)" className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">ভিসা ফি</label>
                  <input type="number" min={0} value={kVisaFee} onChange={(e) => setKVisaFee(e.target.value)} className="w-full h-9 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">মেডিকেল ও ফিঙ্গার</label>
                  <input type="number" min={0} value={kMedFee} onChange={(e) => setKMedFee(e.target.value)} className="w-full h-9 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">এয়ার টিকেট</label>
                  <input type="number" min={0} value={kTicketFee} onChange={(e) => setKTicketFee(e.target.value)} className="w-full h-9 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">সার্ভিস চার্জ</label>
                  <input type="number" min={0} value={kServiceFee} onChange={(e) => setKServiceFee(e.target.value)} className="w-full h-9 px-3 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm" />
                </div>
              </div>
              <input value={kJobs} onChange={(e) => setKJobs(e.target.value)} placeholder="কাজের ধরন" className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input value={kTime} onChange={(e) => setKTime(e.target.value)} placeholder="প্রসেসিং সময়" className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
                <input value={kSalary} onChange={(e) => setKSalary(e.target.value)} placeholder="সম্ভাব্য বেতন" className="h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
              </div>
              <input value={kContract} onChange={(e) => setKContract(e.target.value)} placeholder="চুক্তির মেয়াদ" className="w-full h-10 px-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
              <textarea rows={2} value={kDocs} onChange={(e) => setKDocs(e.target.value)} placeholder="প্রয়োজনীয় কাগজপত্র" className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm" />
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={kActive} onChange={(e) => setKActive(e.target.checked)} className="accent-[#0F766E]" />
                প্যাকেজটি ওয়েবসাইটে সক্রিয় রাখুন
              </label>
              <div className="pt-2 flex justify-end gap-2.5">
                <button type="button" onClick={() => setPkgModalOpen(false)} className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg cursor-pointer">বাতিল</button>
                <button type="submit" disabled={actionBusy} className="px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer">সংরক্ষণ</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
