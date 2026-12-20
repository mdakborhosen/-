export type ProcessingStage =
  | 'ফাইল জমা'
  | 'মেডিকেল ও ফিঙ্গার'
  | 'পুলিশ ক্লিয়ারেন্স'
  | 'তৃতীয় দেশের ভিসা গ্রহণ'
  | 'তৃতীয় দেশে গমন ও সাক্ষাৎকার'
  | 'ভিসা প্রসেসিং'
  | 'ম্যানপাওয়ার ও বিএমইটি'
  | 'টিকেট ও ফ্লাইট'
  | 'সম্পন্ন';

export const PROCESSING_STAGES: ProcessingStage[] = [
  'ফাইল জমা',
  'মেডিকেল ও ফিঙ্গার',
  'পুলিশ ক্লিয়ারেন্স',
  'তৃতীয় দেশের ভিসা গ্রহণ',
  'তৃতীয় দেশে গমন ও সাক্ষাৎকার',
  'ভিসা প্রসেসিং',
  'ম্যানপাওয়ার ও বিএমইটি',
  'টিকেট ও ফ্লাইট',
  'সম্পন্ন',
];

export const STAGE_DESCRIPTIONS: Record<ProcessingStage, string> = {
  'ফাইল জমা': 'পাসপোর্ট ও প্রাথমিক কাগজপত্র অফিসে গ্রহণ ও যাচাই করা হয়েছে।',
  'মেডিকেল ও ফিঙ্গার': 'অনুমোদিত মেডিকেল সেন্টারে স্বাস্থ্য পরীক্ষা ও বায়োমেট্রিক সম্পন্ন।',
  'পুলিশ ক্লিয়ারেন্স': 'থানা ও জেলা পর্যায় থেকে পুলিশ ক্লিয়ারেন্স সনদ অনুমোদন।',
  'তৃতীয় দেশের ভিসা গ্রহণ': 'দূতাবাস সাক্ষাৎকারের জন্য তৃতীয় দেশের (যেমন: ইন্ডিয়া) ভিসা গ্রহণ।',
  'তৃতীয় দেশে গমন ও সাক্ষাৎকার': 'দূতাবাসে ফাইল জমা ও সাক্ষাৎকারের জন্য তৃতীয় দেশে গমন।',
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
export type NoticeCategory = 'জরুরি নোটিশ' | 'ভিসা সংবাদ' | 'ফ্লাইট আপডেট' | 'সাধারণ ঘোষণা';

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
  transitCountry?: string;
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

export interface AgencyNotice {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  dateLabel: string;
  isActive: boolean;
  createdAt?: unknown;
}

export type AppView = 'home' | 'client-dashboard' | 'countries' | 'services' | 'admin';

export interface CountryOption {
  nameBn: string;
  nameEn: string;
  region?: string;
  noMedicalByDefault?: boolean;
  defaultTransitCountry?: string;
}

export const COMMON_COUNTRIES: CountryOption[] = [
  { nameBn: 'সৌদি আরব', nameEn: 'Saudi Arabia', region: 'মধ্যপ্রাচ্য' },
  { nameBn: 'সংযুক্ত আরব আমিরাত', nameEn: 'UAE / Dubai', region: 'মধ্যপ্রাচ্য' },
  { nameBn: 'মালয়েশিয়া', nameEn: 'Malaysia', region: 'দক্ষিণ-পূর্ব এশিয়া' },
  { nameBn: 'কাতার', nameEn: 'Qatar', region: 'মধ্যপ্রাচ্য' },
  { nameBn: 'ওমান', nameEn: 'Oman', region: 'মধ্যপ্রাচ্য' },
  { nameBn: 'কুয়েত', nameEn: 'Kuwait', region: 'মধ্যপ্রাচ্য' },
  { nameBn: 'বাহরাইন', nameEn: 'Bahrain', region: 'মধ্যপ্রাচ্য' },
  { nameBn: 'রোমানিয়া', nameEn: 'Romania', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'পোল্যান্ড', nameEn: 'Poland', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'পর্তুগাল', nameEn: 'Portugal', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'ক্রোয়েশিয়া', nameEn: 'Croatia', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'মাল্টা', nameEn: 'Malta', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'হাঙ্গেরি', nameEn: 'Hungary', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'সার্বিয়া', nameEn: 'Serbia', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'বুলগেরিয়া', nameEn: 'Bulgaria', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'লিথুয়ানিয়া', nameEn: 'Lithuania', region: 'ইউরোপ', noMedicalByDefault: true, defaultTransitCountry: 'ইন্ডিয়া' },
  { nameBn: 'ইতালি', nameEn: 'Italy', region: 'ইউরোপ', noMedicalByDefault: true },
  { nameBn: 'তুরস্ক', nameEn: 'Turkey', region: 'ইউরোপ', noMedicalByDefault: true },
  { nameBn: 'সিঙ্গাপুর', nameEn: 'Singapore', region: 'দক্ষিণ-পূর্ব এশিয়া' },
  { nameBn: 'জাপান', nameEn: 'Japan', region: 'পূর্ব এশিয়া' },
  { nameBn: 'দক্ষিণ কোরিয়া', nameEn: 'South Korea', region: 'পূর্ব এশিয়া' },
  { nameBn: 'থাইল্যান্ড', nameEn: 'Thailand', region: 'দক্ষিণ-পূর্ব এশিয়া', noMedicalByDefault: true },
  { nameBn: 'কানাডা', nameEn: 'Canada', region: 'উত্তর আমেরিকা', noMedicalByDefault: true },
  { nameBn: 'যুক্তরাজ্য', nameEn: 'United Kingdom', region: 'ইউরোপ', noMedicalByDefault: true },
];

export const COMMON_TRANSIT_COUNTRIES: CountryOption[] = [
  { nameBn: 'ইন্ডিয়া', nameEn: 'India (New Delhi)', region: 'দক্ষিণ এশিয়া' },
  { nameBn: 'নেপাল', nameEn: 'Nepal (Kathmandu)', region: 'দক্ষিণ এশিয়া' },
  { nameBn: 'থাইল্যান্ড', nameEn: 'Thailand (Bangkok)', region: 'দক্ষিণ-পূর্ব এশিয়া' },
  { nameBn: 'মালয়েশিয়া', nameEn: 'Malaysia (KL)', region: 'দক্ষিণ-পূর্ব এশিয়া' },
  { nameBn: 'সংযুক্ত আরব আমিরাত', nameEn: 'UAE (Dubai)', region: 'মধ্যপ্রাচ্য' },
];

export function isNoMedicalCountry(countryName: string): boolean {
  const q = countryName.trim().toLowerCase();
  if (!q) return false;
  return COMMON_COUNTRIES.some(
    (c) =>
      c.noMedicalByDefault &&
      (c.nameBn.toLowerCase() === q || c.nameEn.toLowerCase() === q)
  );
}

export function getDefaultTransitCountry(countryName: string): string {
  const q = countryName.trim().toLowerCase();
  if (!q) return '';
  const match = COMMON_COUNTRIES.find(
    (c) =>
      c.defaultTransitCountry &&
      (c.nameBn.toLowerCase() === q || c.nameEn.toLowerCase() === q)
  );
  return match?.defaultTransitCountry || '';
}

export interface ApplicableStage {
  stage: ProcessingStage;
  canonicalIndex: number;
  label: string;
  description: string;
}

export function getStageDisplayLabel(
  stage: ProcessingStage,
  flags?: Pick<ClientFile, 'medicalStatus' | 'fingerStatus' | 'transitCountry'>
): string {
  const transit = flags?.transitCountry?.trim();
  if (stage === 'তৃতীয় দেশের ভিসা গ্রহণ') {
    return transit ? `${transit} ভিসা গ্রহণ` : 'তৃতীয় দেশের ভিসা গ্রহণ';
  }
  if (stage === 'তৃতীয় দেশে গমন ও সাক্ষাৎকার') {
    return transit ? `${transit} গমন ও সাক্ষাৎকার` : 'তৃতীয় দেশে গমন ও সাক্ষাৎকার';
  }
  if (stage === 'মেডিকেল ও ফিঙ্গার' && flags) {
    const needsMedical = flags.medicalStatus !== 'প্রযোজ্য নয়';
    const needsFinger = flags.fingerStatus !== 'প্রযোজ্য নয়';
    if (needsMedical && !needsFinger) return 'মেডিকেল পরীক্ষা';
    if (!needsMedical && needsFinger) return 'ফিঙ্গারপ্রিন্ট';
  }
  return stage;
}

export function getApplicableStages(
  flags: Pick<ClientFile, 'medicalStatus' | 'fingerStatus' | 'policeClearanceStatus' | 'transitCountry'>
): ApplicableStage[] {
  const needsMedical = flags.medicalStatus !== 'প্রযোজ্য নয়';
  const needsFinger = flags.fingerStatus !== 'প্রযোজ্য নয়';
  const needsPolice = flags.policeClearanceStatus !== 'প্রযোজ্য নয়';
  const transit = flags.transitCountry?.trim() || '';

  const result: ApplicableStage[] = [
    {
      stage: 'ফাইল জমা',
      canonicalIndex: 0,
      label: 'ফাইল জমা',
      description: STAGE_DESCRIPTIONS['ফাইল জমা'],
    },
  ];

  if (needsMedical || needsFinger) {
    let label = 'মেডিকেল ও ফিঙ্গার';
    let description = STAGE_DESCRIPTIONS['মেডিকেল ও ফিঙ্গার'];
    if (needsMedical && !needsFinger) {
      label = 'মেডিকেল পরীক্ষা';
      description = 'অনুমোদিত মেডিকেল সেন্টারে স্বাস্থ্য পরীক্ষা ও ফিটনেস রিপোর্ট।';
    } else if (!needsMedical && needsFinger) {
      label = 'ফিঙ্গারপ্রিন্ট';
      description = 'বায়োমেট্রিক ফিঙ্গারপ্রিন্ট ও নিবন্ধন সম্পন্নকরণ।';
    }
    result.push({
      stage: 'মেডিকেল ও ফিঙ্গার',
      canonicalIndex: 1,
      label,
      description,
    });
  }

  if (needsPolice) {
    result.push({
      stage: 'পুলিশ ক্লিয়ারেন্স',
      canonicalIndex: 2,
      label: 'পুলিশ ক্লিয়ারেন্স',
      description: STAGE_DESCRIPTIONS['পুলিশ ক্লিয়ারেন্স'],
    });
  }

  if (transit) {
    result.push(
      {
        stage: 'তৃতীয় দেশের ভিসা গ্রহণ',
        canonicalIndex: 3,
        label: `${transit} ভিসা গ্রহণ`,
        description: `দূতাবাস সাক্ষাৎকারের জন্য ${transit} ভিসা প্রসেসিং ও গ্রহণ।`,
      },
      {
        stage: 'তৃতীয় দেশে গমন ও সাক্ষাৎকার',
        canonicalIndex: 4,
        label: `${transit} গমন ও সাক্ষাৎকার`,
        description: `মূল দূতাবাসে পাসপোর্ট জমা ও সাক্ষাৎকারের জন্য ${transit} গমন।`,
      }
    );
  }

  result.push(
    {
      stage: 'ভিসা প্রসেসিং',
      canonicalIndex: 5,
      label: 'ভিসা প্রসেসিং',
      description: STAGE_DESCRIPTIONS['ভিসা প্রসেসিং'],
    },
    {
      stage: 'ম্যানপাওয়ার ও বিএমইটি',
      canonicalIndex: 6,
      label: 'ম্যানপাওয়ার ও বিএমইটি',
      description: STAGE_DESCRIPTIONS['ম্যানপাওয়ার ও বিএমইটি'],
    },
    {
      stage: 'টিকেট ও ফ্লাইট',
      canonicalIndex: 7,
      label: 'টিকেট ও ফ্লাইট',
      description: STAGE_DESCRIPTIONS['টিকেট ও ফ্লাইট'],
    },
    {
      stage: 'সম্পন্ন',
      canonicalIndex: 8,
      label: 'সম্পন্ন',
      description: STAGE_DESCRIPTIONS['সম্পন্ন'],
    }
  );

  return result;
}

export function getEffectiveStageProgress(
  file: Pick<
    ClientFile,
    'stageIndex' | 'currentStage' | 'medicalStatus' | 'fingerStatus' | 'policeClearanceStatus' | 'transitCountry'
  >
): {
  applicableStages: ApplicableStage[];
  activeStepIndex: number;
  totalSteps: number;
  progressPercent: number;
  displayCurrentLabel: string;
} {
  const applicableStages = getApplicableStages(file);
  const canonical = Math.min(Math.max(0, file.stageIndex), PROCESSING_STAGES.length - 1);

  let activeStepIndex = applicableStages.findIndex((s) => s.stage === file.currentStage);
  if (activeStepIndex === -1) {
    let nearest = 0;
    for (let i = 0; i < applicableStages.length; i++) {
      if (applicableStages[i].canonicalIndex <= canonical) {
        nearest = i;
      }
    }
    activeStepIndex = nearest;
  }

  const totalSteps = applicableStages.length;
  const progressPercent = totalSteps > 0 ? Math.round(((activeStepIndex + 1) / totalSteps) * 100) : 0;
  const displayCurrentLabel = applicableStages[activeStepIndex]?.label || getStageDisplayLabel(file.currentStage, file);

  return {
    applicableStages,
    activeStepIndex,
    totalSteps,
    progressPercent,
    displayCurrentLabel,
  };
}

export function getDefaultStageMessage(
  stage: ProcessingStage,
  flags?: Pick<ClientFile, 'medicalStatus' | 'fingerStatus' | 'policeClearanceStatus' | 'visaStatus' | 'bmetStatus' | 'transitCountry'>,
  destinationCountry?: string
): string {
  const countryPrefix = destinationCountry?.trim() ? `${destinationCountry.trim()} গমনের জন্য ` : '';
  const transit = flags?.transitCountry?.trim() || 'তৃতীয় দেশ';
  const needsMedical = !flags || flags.medicalStatus !== 'প্রযোজ্য নয়';
  const needsFinger = !flags || flags.fingerStatus !== 'প্রযোজ্য নয়';

  switch (stage) {
    case 'ফাইল জমা':
      return `${countryPrefix}মূল পাসপোর্ট ও প্রাথমিক কাগজপত্র অফিসে গৃহীত হয়েছে এবং যাচাইয়ের কাজ চলছে।`;
    case 'মেডিকেল ও ফিঙ্গার':
      if (needsMedical && !needsFinger) {
        return flags?.medicalStatus === 'ফিট'
          ? 'অনুমোদিত মেডিকেল সেন্টারে স্বাস্থ্য পরীক্ষা সম্পন্ন হয়েছে এবং রিপোর্ট ফিট এসেছে।'
          : 'অনুমোদিত মেডিকেল সেন্টারে স্বাস্থ্য পরীক্ষার প্রক্রিয়া চলমান রয়েছে।';
      }
      if (!needsMedical && needsFinger) {
        return flags?.fingerStatus === 'সম্পন্ন'
          ? 'বায়োমেট্রিক ফিঙ্গারপ্রিন্ট ও নিবন্ধন সফলভাবে সম্পন্ন হয়েছে।'
          : 'বায়োমেট্রিক ফিঙ্গারপ্রিন্ট নিবন্ধনের প্রক্রিয়া চলমান রয়েছে।';
      }
      if (flags?.medicalStatus === 'ফিট' && flags?.fingerStatus === 'সম্পন্ন') {
        return 'মেডিকেল রিপোর্ট ফিট এসেছে এবং বায়োমেট্রিক ফিঙ্গারপ্রিন্ট সফলভাবে সম্পন্ন হয়েছে।';
      }
      if (flags?.medicalStatus === 'ফিট') {
        return 'মেডিকেল রিপোর্ট ফিট এসেছে। এখন বায়োমেট্রিক ফিঙ্গারপ্রিন্ট প্রক্রিয়াধীন রয়েছে।';
      }
      return 'মেডিকেল পরীক্ষা ও বায়োমেট্রিক ফিঙ্গারপ্রিন্টের প্রক্রিয়া চলমান রয়েছে।';
    case 'পুলিশ ক্লিয়ারেন্স':
      return flags?.policeClearanceStatus === 'সম্পন্ন'
        ? 'থানা ও জেলা পর্যায়ের পুলিশ ক্লিয়ারেন্স সনদ অনুমোদিত হয়ে অফিসে গৃহীত হয়েছে।'
        : 'পুলিশ ক্লিয়ারেন্স সনদের আবেদন জমা দেওয়া হয়েছে এবং অনুমোদনের অপেক্ষায় রয়েছে।';
    case 'তৃতীয় দেশের ভিসা গ্রহণ':
      return `${countryPrefix}দূতাবাস সাক্ষাৎকারের লক্ষ্যে ${transit} ভিসা আবেদন প্রক্রিয়াধীন রয়েছে এবং অনুমোদনের পর পাসপোর্ট গ্রহণ করা হবে।`;
    case 'তৃতীয় দেশে গমন ও সাক্ষাৎকার':
      return `${countryPrefix}মূল দূতাবাসে পাসপোর্ট জমা ও বায়োমেট্রিক সাক্ষাৎকারের জন্য ${transit} গমনের প্রস্তুতি ও সময়সূচি নিশ্চিত করা হচ্ছে।`;
    case 'ভিসা প্রসেসিং':
      return flags?.visaStatus === 'ইস্যু হয়েছে'
        ? `${countryPrefix}আপনার ওয়ার্ক ভিসা সফলভাবে ইস্যু হয়েছে। পরবর্তী ধাপের প্রস্তুতি চলছে।`
        : `${countryPrefix}দূতাবাস ও নিয়োগকর্তার মাধ্যমে ভিসা স্ট্যাম্পিংয়ের প্রক্রিয়া চলমান রয়েছে।`;
    case 'ম্যানপাওয়ার ও বিএমইটি':
      return flags?.bmetStatus === 'সম্পন্ন'
        ? 'বিএমইটি (BMET) ম্যানপাওয়ার ছাড়পত্র ও স্মার্ট কার্ড সফলভাবে সম্পন্ন হয়েছে।'
        : 'বিএমইটি (BMET) ম্যানপাওয়ার ছাড়পত্র ও স্মার্ট কার্ড প্রক্রিয়াধীন রয়েছে।';
    case 'টিকেট ও ফ্লাইট':
      return `${countryPrefix}চূড়ান্ত এয়ার টিকেট বুকিং ও ফ্লাইটের সময়সূচি নিশ্চিতকরণের কাজ চলছে।`;
    case 'সম্পন্ন':
      return `${countryPrefix}সকল প্রক্রিয়া সফলভাবে সম্পন্ন হয়েছে। শুভ যাত্রা!`;
    default:
      return `${stage} ধাপের কাজ চলমান রয়েছে।`;
  }
}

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
