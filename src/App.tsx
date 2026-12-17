import React, { useCallback, useEffect, useState } from 'react';
import { Menu, Moon, Sun, Trees, X } from 'lucide-react';
import { api, getAuthToken, setAuthToken } from './api';
import {
  CarbonSummaryData,
  DashboardData,
  FeedbackItem,
  LocationSite,
  MonitoringSummary,
  PhotoItem,
  PlantationDrive,
  PlantationRecord,
  PublicConfig,
  SurvivalReport,
  TreeRecord,
  User,
} from './types';
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';
import { PlantationDrivesPage } from './pages/PlantationDrivesPage';
import { PlantationsHealthCarbonPage } from './pages/PlantationsHealthCarbonPage';
import { ReportsPage } from './pages/ReportsPage';
import { AuthAndPortalPage } from './pages/AuthAndPortalPage';
import { PublicTreePage } from './pages/PublicTreePage';
import { LiveMap } from './components/LiveMap';

type Tab = 'home' | 'dashboard' | 'drives' | 'plantations' | 'map' | 'carbon' | 'reports' | 'auth';

function readTreeUidFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const qTree = params.get('tree');
  if (qTree) return qTree.trim();
  const match = window.location.pathname.match(/^\/trees\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [dark, setDark] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [publicTreeUid, setPublicTreeUid] = useState<string | null>(() => readTreeUidFromUrl());

  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [locations, setLocations] = useState<LocationSite[]>([]);
  const [drives, setDrives] = useState<PlantationDrive[]>([]);
  const [trees, setTrees] = useState<TreeRecord[]>([]);
  const [monitoringSummary, setMonitoringSummary] = useState<MonitoringSummary | null>(null);
  const [survivalReports, setSurvivalReports] = useState<SurvivalReport[]>([]);
  const [carbonSummary, setCarbonSummary] = useState<CarbonSummaryData | null>(null);
  const [records, setRecords] = useState<PlantationRecord[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [selectedMapLocationId, setSelectedMapLocationId] = useState<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const onPopState = () => {
      setPublicTreeUid(readTreeUidFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadAllData = useCallback(async () => {
    const [cfg, dash, locs, drvs, trs, monSum, survReps, carbSum, recs, phs, fbs] = await Promise.all([
      api.get<PublicConfig>('/api/config/public'),
      api.get<DashboardData>('/api/dashboard'),
      api.get<{ locations: LocationSite[] }>('/api/locations'),
      api.get<{ drives: PlantationDrive[] }>('/api/drives'),
      api.get<{ trees: TreeRecord[] }>('/api/trees'),
      api.get<MonitoringSummary>('/api/monitoring/summary'),
      api.get<{ reports: SurvivalReport[] }>('/api/survival-reports'),
      api.get<CarbonSummaryData>('/api/carbon/summary'),
      api.get<{ records: PlantationRecord[] }>('/api/plantations'),
      api.get<{ photos: PhotoItem[] }>('/api/photos'),
      api.get<{ feedback: FeedbackItem[] }>('/api/feedback'),
    ]);
    setConfig(cfg);
    setDashboard(dash);
    setLocations(locs.locations);
    setDrives(drvs.drives);
    setTrees(trs.trees);
    setMonitoringSummary(monSum);
    setSurvivalReports(survReps.reports);
    setCarbonSummary(carbSum);
    setRecords(recs.records);
    setPhotos(phs.photos);
    setFeedback(fbs.feedback);
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          const me = await api.get<{ user: User }>('/api/auth/me');
          if (me?.user) {
            setUser(me.user);
          }
        } catch {
          setAuthToken(null);
          setUser(null);
        }
      }
      await loadAllData();
    };
    bootstrap().catch((err) => console.error('Initial load error:', err));
  }, [loadAllData]);

  const navigate = (next: string) => {
    if (publicTreeUid) {
      setPublicTreeUid(null);
      window.history.pushState({}, '', '/');
    }
    setTab(next as Tab);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPublicTree = (treeUid: string) => {
    setPublicTreeUid(treeUid);
    window.history.pushState({}, '', `/?tree=${encodeURIComponent(treeUid)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closePublicTree = () => {
    setPublicTreeUid(null);
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewOnMap = (locationId: number) => {
    setSelectedMapLocationId(locationId);
    navigate('map');
  };

  const handleAuthSuccess = async (signedInUser: User, token: string) => {
    setAuthToken(token);
    setUser(signedInUser);
    await loadAllData();
    if (tab === 'auth') {
      navigate('drives');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    loadAllData().catch(() => {});
    navigate('home');
  };

  const navItems: Array<{ id: Tab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'drives', label: 'Drives' },
    { id: 'plantations', label: 'Plantations' },
    { id: 'map', label: 'Live Map' },
    { id: 'carbon', label: 'Carbon' },
    { id: 'reports', label: 'Reports' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--tx)]">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--bd)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-[var(--g7)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trees className="h-5 w-5" />
            <span className="font-display">GreenTrack 360</span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-[var(--mu)]">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  !publicTreeUid && tab === item.id
                    ? 'border-[var(--g7)] text-[var(--g7)] font-semibold'
                    : 'border-transparent hover:text-[var(--tx)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Account Action + Theme Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle color theme"
              className="rounded-lg border border-[var(--bd)] p-2 text-[var(--mu)] hover:text-[var(--tx)] cursor-pointer"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="rounded-lg bg-[var(--g7)] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? `${user.name} (${user.role})` : 'Sign In / Portal'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenu((m) => !m)}
              aria-label="Toggle menu"
              className="lg:hidden rounded-lg border border-[var(--bd)] p-2 text-[var(--tx)] cursor-pointer"
            >
              {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="lg:hidden border-t border-[var(--bd)] bg-[var(--card)] px-4 py-3 flex flex-wrap gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                  !publicTreeUid && tab === item.id ? 'bg-[var(--g1)] text-[var(--g7)]' : 'text-[var(--mu)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {publicTreeUid ? (
          <PublicTreePage treeUid={publicTreeUid} onBack={closePublicTree} />
        ) : (
          <>
            {tab === 'home' && (
              <HomePage
                dashboard={dashboard}
                carbonSummary={carbonSummary}
                drives={drives}
                user={user}
                onNavigate={navigate}
              />
            )}

            {tab === 'dashboard' && (
              <DashboardPage
                dashboard={dashboard}
                locations={locations}
                drives={drives}
                trees={trees}
                photos={photos}
                onNavigate={navigate}
              />
            )}

            {tab === 'drives' && (
              <PlantationDrivesPage
                user={user}
                locations={locations}
                drives={drives}
                trees={trees}
                monitoringSummary={monitoringSummary}
                survivalReports={survivalReports}
                feedback={feedback}
                onRefresh={loadAllData}
                onViewOnMap={handleViewOnMap}
                onRequireLogin={() => navigate('auth')}
                onOpenPublicTree={openPublicTree}
              />
            )}

            {tab === 'plantations' && (
              <PlantationsHealthCarbonPage
                mode="plantations"
                user={user}
                records={records}
                locations={locations}
                drives={drives}
                carbonSummary={carbonSummary}
                onRefresh={loadAllData}
              />
            )}

            {tab === 'carbon' && (
              <PlantationsHealthCarbonPage
                mode="carbon"
                user={user}
                records={records}
                locations={locations}
                drives={drives}
                carbonSummary={carbonSummary}
                onRefresh={loadAllData}
              />
            )}

            {tab === 'map' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-[var(--g9)]">Live Plantation Map &amp; GPS</h1>
                    <p className="mt-1 text-sm text-[var(--mu)]">
                      Explore exact plantation locations, saved GPS coordinates, Google Maps links, and turn-by-turn directions.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('drives')}
                    className="rounded-lg border border-[var(--g7)] px-3.5 py-2 text-xs font-semibold text-[var(--g7)] hover:bg-[var(--g1)] cursor-pointer"
                  >
                    Manage Drives &amp; Locations
                  </button>
                </div>
                <LiveMap
                  locations={locations}
                  drives={drives}
                  selectedLocationId={selectedMapLocationId}
                  onSelectLocation={(loc) => setSelectedMapLocationId(loc.id)}
                  heightClass="h-[520px]"
                />
              </div>
            )}

            {tab === 'reports' && (
              <ReportsPage user={user} config={config} drives={drives} locations={locations} photos={photos} />
            )}

            {tab === 'auth' && (
              <AuthAndPortalPage
                user={user}
                config={config}
                drives={drives}
                trees={trees}
                monitoringSummary={monitoringSummary}
                survivalReports={survivalReports}
                carbonSummary={carbonSummary}
                onAuthSuccess={handleAuthSuccess}
                onLogout={handleLogout}
                onRefresh={loadAllData}
                onNavigate={navigate}
                onOpenPublicTree={openPublicTree}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[var(--bd)] bg-[var(--card)] py-5 text-center text-xs text-[var(--mu)] px-4">
        GreenTrack 360 · Smart Tree Plantation &amp; Carbon Offset Monitoring · Carbon figures are species-rate estimates, not verified credits ·{' '}
        <a href="/api/download-zip" className="font-semibold text-[var(--g7)] hover:underline">
          Download Updated Full-Stack ZIP
        </a>
      </footer>
    </div>
  );
}
