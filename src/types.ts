export type ProcessingStage =
  | 'ফাইল জমা'
  | 'মেডিকেল ও ফিঙ্গার'
  | 'পুলিশ ক্লিয়ারেন্স'
  | 'ভিসা প্রসেসিং'
  | 'ম্যানপাওয়ার ও বিএমইটি'
  | 'টিকেট ও ফ্লাইট'
  | 'সম্পন্ন';

export const PROCESSING_STAGES: ProcessingStage[] = [
  'ফাইল জমা',
  'মেডিকেল ও ফিঙ্গার',
  'পুলিশ ক্লিয়ারেন্স',
  'ভিসা প্রসেসিং',
  'ম্যানপাওয়ার ও বিএমইটি',
  'টিকেট ও ফ্লাইট',
  'সম্পন্ন',
];

export const STAGE_DESCRIPTIONS: Record<ProcessingStage, string> = {
  'ফাইল জমা': 'পাসপোর্ট ও প্রাথমিক কাগজপত্র অফিসে গ্রহণ ও যাচাই করা হয়েছে।',
  'মেডিকেল ও ফিঙ্গার': 'অনুমোদিত মেডিকেল সেন্টারে স্বাস্থ্য পরীক্ষা ও বায়োমেট্রিক সম্পন্ন।',
  'পুলিশ ক্লিয়ারেন্স': 'থানা ও জেলা পর্যায় থেকে পুলিশ ক্লিয়ারেন্স সনদ অনুমোদন।',
  'ভিসা প্রসেসিং': 'দূতাবাস ও নিয়োগকর্তার মাধ্যমে ওয়ার্ক ভিসা স্ট্যাম্পিং প্রক্রিয়াধীন।',
  'ম্যানপাওয়ার ও বিএমইটি': 'জনশক্তি কর্মসংস্থান ও প্রশিক্ষণ ব্যুরো (BMET) ছাড়পত্র ও স্মার্ট কার্ড।',
  'টিকেট ও ফ্লাইট': 'চূড়ান্ত এয়ার টিকেট বুকিং ও ফ্লাইটের তারিখ নিশ্চিতকরণ।',
  'সম্পন্ন': 'সকল প্রক্রিয়া সফলভাবে সম্পন্ন এবং প্রস্থান নিশ্চিত হয়েছে।',
};

export type MedicalStatus = 'অপেক্ষমান' | 'ফিট' | 'আনফিট' | 'প্রযোজ্য নয়';
export type BinaryCheckStatus = 'অপেক্ষমান' | 'সম্পন্ন' | 'প্রযোজ্য নয়';
export type VisaStatus = 'অপেক্ষমান' | 'প্রসেসিং' | 'ইস্যু হয়েছে';
export type BmetStatus = 'অপেক্ষমান' | 'প্রসেসিং' | 'সম্পন্ন';
export type PaymentMethod = 'নগদ' | 'ব্যাংক ট্রান্সফার' | 'বিকাশ' | 'নগদ (এমএফএস)' | 'চেক';
export type RegionName = 'মধ্যপ্রাচ্য' | 'দক্ষিণ-পূর্ব এশিয়া' | 'ইউরোপ';
export type InquiryStatus = 'নতুন' | 'যোগাযোগ করা হয়েছে' | 'বন্ধ';

export interface CountryPackage {
  id: string;
  countryCode: string;
  countryNameBn: string;
  countryNameEn: string;
  region: RegionName;
  jobCategories: string;
  totalCost: number;
  visaFee: number;
  medicalAndFingerFee: number;
  airTicketFee: number;
  agencyServiceFee: number;
  processingTime: string;
  monthlySalaryRange: string;
  requiredDocs: string;
  contractYears: string;
  isActive: boolean;
  imageUrl?: string;
}

export interface ClientFile {
  passportNumber: string;
  clientName: string;
  destinationCountry: string;
  visaCategory: string;
  currentStage: ProcessingStage;
  stageIndex: number;
  medicalStatus: MedicalStatus;
  fingerStatus: BinaryCheckStatus;
  policeClearanceStatus: BinaryCheckStatus;
  visaStatus: VisaStatus;
  bmetStatus: BmetStatus;
  totalCost: number;
  paidAmount: number;
  expectedFlightDate: string;
  fileRefCode: string;
  lastUpdateNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClientPrivateInfo {
  phone: string;
  emergencyContact: string;
  address: string;
  internalNotes: string;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  receiptNumber: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  note: string;
  createdAt?: unknown;
}

export interface StageUpdate {
  id: string;
  stage: ProcessingStage;
  message: string;
  dateLabel: string;
  createdAt?: unknown;
}

export interface Inquiry {
  id: string;
  fullName: string;
  phone: string;
  preferredCountry: string;
  message: string;
  status: InquiryStatus;
  createdAt?: unknown;
}

export type AppView = 'home' | 'client-dashboard' | 'countries' | 'services' | 'admin';

export function normalizePassportNumber(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function isValidPassportFormat(passportNo: string): boolean {
  return /^[A-Z0-9-]{6,20}$/.test(passportNo);
}

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳ ${safe.toLocaleString('en-IN')}`;
}

export function formatTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatFirestoreDate(val: unknown): string {
  if (!val) return 'সম্প্রতি';
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    const dt = (val as { toDate: () => Date }).toDate();
    return dt.toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  return 'সম্প্রতি';
}
