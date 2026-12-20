import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ClientDashboard } from './components/ClientDashboard';
import { CountryCostView } from './components/CountryCostView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { ServicesAndInquiryView } from './components/ServicesAndInquiryView';
import { DEFAULT_COUNTRY_PACKAGES } from './data/countryCatalog';
import { auth, db } from './lib/firebase';
import type { AgencyNotice, AppView, CountryPackage } from './types';

function AgencyApp() {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [selectedPassport, setSelectedPassport] = useState('');
  const [inquiryCountry, setInquiryCountry] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [packages, setPackages] = useState<CountryPackage[]>(DEFAULT_COUNTRY_PACKAGES);
  const [notices, setNotices] = useState<AgencyNotice[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadCountryPackages = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, 'countryPackages'), limit(50)));
      if (!snap.empty) {
        const fetched: CountryPackage[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CountryPackage, 'id'>),
        }));
        setPackages(fetched);
      } else {
        setPackages(DEFAULT_COUNTRY_PACKAGES);
      }
    } catch {
      setPackages(DEFAULT_COUNTRY_PACKAGES);
    }
  }, []);

  const loadNotices = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(collection(db, 'notices'), orderBy('createdAt', 'desc'), limit(20))
      );
      setNotices(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AgencyNotice, 'id'>),
        }))
      );
    } catch {
      setNotices([]);
    }
  }, []);

  useEffect(() => {
    void loadCountryPackages();
    void loadNotices();
  }, [loadCountryPackages, loadNotices]);

  const handleNavigate = (view: AppView) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackPassport = (passportNo: string) => {
    setSelectedPassport(passportNo);
    setCurrentView('client-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInquireCountry = (countryNameBn: string) => {
    setInquiryCountry(countryNameBn);
    setInquiryMessage('');
    setCurrentView('services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskAboutFile = (countryNameBn: string, passportNo: string) => {
    setInquiryCountry(countryNameBn);
    setInquiryMessage(`আমার পাসপোর্ট নম্বর ${passportNo}। এই ফাইল ও পেমেন্ট সম্পর্কে বিস্তারিত জানতে চাই।`);
    setCurrentView('services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        isAdminSignedIn={Boolean(user)}
      />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomeView
            packages={packages}
            notices={notices}
            onTrackPassport={handleTrackPassport}
            onNavigate={handleNavigate}
            onInquireCountry={handleInquireCountry}
          />
        )}

        {currentView === 'client-dashboard' && (
          <ClientDashboard
            initialPassport={selectedPassport}
            onBackHome={() => handleNavigate('home')}
            onViewCountries={() => handleNavigate('countries')}
            onAskAboutFile={handleAskAboutFile}
          />
        )}

        {currentView === 'countries' && (
          <CountryCostView
            packages={packages}
            onBackHome={() => handleNavigate('home')}
            onInquireCountry={handleInquireCountry}
          />
        )}

        {currentView === 'services' && (
          <ServicesAndInquiryView
            packages={packages}
            initialCountry={inquiryCountry}
            initialMessage={inquiryMessage}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentView === 'admin' && (
          <AdminDashboard
            user={user}
            authReady={authReady}
            onBackHome={() => handleNavigate('home')}
            onOpenClientPreview={handleTrackPassport}
            packages={packages}
            onRefreshPackages={loadCountryPackages}
            notices={notices}
            onRefreshNotices={loadNotices}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-bold text-[#0F172A]">প্রবাস পথ</p>
            <p className="text-xs text-slate-500 mt-1">
              বাড়ি ৪২, রোড ১১, বনানী, ঢাকা-১২১৩ · হটলাইন: +880 1711-000000
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <button type="button" onClick={() => handleNavigate('home')} className="hover:text-[#0F172A] cursor-pointer">
              হোম
            </button>
            <button type="button" onClick={() => handleNavigate('client-dashboard')} className="hover:text-[#0F172A] cursor-pointer">
              পাসপোর্ট ট্র্যাক
            </button>
            <button type="button" onClick={() => handleNavigate('countries')} className="hover:text-[#0F172A] cursor-pointer">
              দেশের খরচ
            </button>
            <button type="button" onClick={() => handleNavigate('services')} className="hover:text-[#0F172A] cursor-pointer">
              সেবাসমূহ
            </button>
          </nav>
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} প্রবাস পথ ওভারসিজ
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AgencyApp />
    </ErrorBoundary>
  );
}
