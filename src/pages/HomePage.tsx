import React from 'react';
import { ArrowRight, BarChart3, Calculator, ClipboardList, MapPin, ShieldCheck, Stethoscope } from 'lucide-react';
import { CarbonSummaryData, DashboardData, PlantationDrive, User } from '../types';
import { CarbonOffsetCalculator } from '../components/CarbonOffsetCalculator';

interface HomePageProps {
  dashboard: DashboardData | null;
  carbonSummary?: CarbonSummaryData | null;
  drives?: PlantationDrive[];
  user: User | null;
  onNavigate: (tab: string) => void;
}

export function HomePage({ dashboard, carbonSummary, drives = [], user, onNavigate }: HomePageProps) {
  const stats = dashboard?.stats;

  const features = [
    {
      icon: ClipboardList,
      title: 'Plantation drives & tree tracking',
      desc: 'Admins publish drives with species & volunteer capacity; volunteers join drives and log tagged trees with QR codes.',
    },
    {
      icon: MapPin,
      title: 'Interactive live GPS map',
      desc: 'Capture live GPS coordinates, view exact site addresses, open Google Maps, and launch turn-by-turn directions.',
    },
    {
      icon: Stethoscope,
      title: 'Tree monitoring & QR codes',
      desc: 'Track Healthy, Needs Attention, and Not Surviving trees with chronological notes, photos, and public QR tree passports.',
    },
    {
      icon: Calculator,
      title: 'Carbon offset calculator',
      desc: 'Transparent per-species CO2 sequestration estimates based on survival rate and planting age.',
      action: () => {
        document.getElementById('carbon-offset-calculator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
      actionLabel: 'Calculate Carbon Offset ↓',
    },
    {
      icon: BarChart3,
      title: 'PDF, Excel & Google Drive',
      desc: 'Generate filtered reports, export formatted PDF and Excel workbooks, and organize uploads into drive folders.',
    },
    {
      icon: ShieldCheck,
      title: 'Admin & Volunteer access control',
      desc: 'Dedicated workflows for Administrators and Community Volunteers with server-verified drive authorization.',
    },
  ];

  const steps = [
    'Sign in as an Administrator or register as a Community Volunteer',
    'Publish plantation drives, map GPS locations, and register volunteer slots',
    'Join drives, plant trees with unique Tree IDs, upload photos, and log updates',
    'Scan Tree QR codes, monitor live progress, and export PDF/Excel reports',
  ];

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#14532d] via-[#15803d] to-[#22c55e] text-white">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="p-7 sm:p-10 lg:col-span-7 flex flex-col justify-center">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
              Smart Tree Plantation &amp; Carbon Offset Monitoring
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base text-emerald-50/90 leading-relaxed">
              Record plantations, coordinate field events, map every site with live GPS, track tree survival, and generate verified PDF and Excel reports in one unified platform.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(user ? 'dashboard' : 'auth')}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#14532d] transition hover:bg-emerald-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? 'Open Dashboard' : 'Get Started'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0d3d20] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c17] whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Live Map
              </button>
            </div>
          </div>

          <div className="relative min-h-[240px] lg:col-span-5">
            <img
              src="/src/assets/images/hero_plantation_canopy_1797397338166.jpg"
              alt="Volunteers planting saplings along a sunlit riverbank"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14532d]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#15803d]/60 lg:via-transparent" />
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--g7)] tabular-nums">
            {stats ? stats.totalTreesPlanted.toLocaleString('en-IN') : '—'}
          </div>
          <div className="mt-1 text-xs font-medium text-[var(--mu)]">Trees planted</div>
        </div>
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--g7)] tabular-nums">
            {stats ? `${stats.survivalRate.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-1 text-xs font-medium text-[var(--mu)]">Survival rate</div>
        </div>
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--g7)] tabular-nums">
            {stats ? `${Math.round(stats.estimatedCo2Kg / 1000).toLocaleString('en-IN')} t` : '—'}
          </div>
          <div className="mt-1 text-xs font-medium text-[var(--mu)]">Estimated CO2 absorbed</div>
        </div>
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--g7)] tabular-nums">
            {stats ? stats.totalLocations : '—'}
          </div>
          <div className="mt-1 text-xs font-medium text-[var(--mu)]">Mapped plantation sites</div>
        </div>
      </section>

      {/* Features */}
      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl font-bold text-[var(--g9)]">Platform Capabilities</h2>
          <span className="text-xs text-[var(--mu)]">Full-stack database · Live GPS · Reports</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                onClick={f.action}
                className={`rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5 transition hover:border-[var(--g5)] ${
                  f.action ? 'cursor-pointer' : ''
                }`}
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--g1)] text-[var(--g7)]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-base font-bold text-[var(--tx)]">{f.title}</h3>
                <p className="mt-1.5 text-sm text-[var(--mu)] leading-relaxed">{f.desc}</p>
                {f.actionLabel && (
                  <div className="mt-3 text-xs font-semibold text-[var(--g7)]">{f.actionLabel}</div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Carbon Offset Calculator */}
      <CarbonOffsetCalculator
        rates={carbonSummary?.rates || []}
        drives={drives}
        defaultSurvivalRate={stats?.survivalRate}
        onOpenCarbonDashboard={() => onNavigate('carbon')}
      />

      {/* How It Works */}
      <section>
        <h2 className="mb-4 text-2xl font-bold text-[var(--g9)]">How GreenTrack 360 Works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((text, idx) => (
            <div key={text} className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
              <div className="text-xs font-semibold text-[var(--g7)] font-mono">0{idx + 1}. Workflow Step</div>
              <p className="mt-2 text-sm font-medium text-[var(--tx)] leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Disclaimer */}
      <div className="rounded-xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/60 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        Initial ecological sites and historical plantation records are pre-loaded for evaluation. Carbon sequestration values are transparent species-rate estimates, not audited carbon credits.
      </div>
    </div>
  );
}
