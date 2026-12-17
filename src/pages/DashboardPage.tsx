import React from 'react';
import { AlertTriangle, Calendar, CheckCircle2, HeartPulse, Trees, Users, XCircle } from 'lucide-react';
import { DashboardData, LocationSite, PhotoItem, PlantationDrive, TreeRecord } from '../types';
import { BarChart, HealthDistributionBar, LineTrendChart } from '../components/Charts';
import { LiveMap } from '../components/LiveMap';

interface DashboardPageProps {
  dashboard: DashboardData | null;
  locations: LocationSite[];
  drives: PlantationDrive[];
  trees?: TreeRecord[];
  photos?: PhotoItem[];
  onNavigate: (tab: string) => void;
}

export function DashboardPage({ dashboard, locations, drives, trees = [], photos = [], onNavigate }: DashboardPageProps) {
  if (!dashboard) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-[var(--bd)] bg-[var(--card)]" />
        ))}
      </div>
    );
  }

  const { stats, healthBreakdown, driveProgress, monthlyPlantations, yearlyCarbon, survivalBySite } = dashboard;

  const kpis = [
    { label: 'Total Plantation Drives', value: stats.totalDrives.toLocaleString('en-IN'), icon: Calendar },
    { label: 'Active Drives', value: stats.activeDrives.toLocaleString('en-IN'), icon: Calendar },
    { label: 'Completed Drives', value: stats.completedDrives.toLocaleString('en-IN'), icon: CheckCircle2 },
    { label: 'Total Volunteers Joined', value: stats.totalRegisteredVolunteers.toLocaleString('en-IN'), icon: Users },
    { label: 'Total Trees Planted', value: stats.totalTreesPlanted.toLocaleString('en-IN'), icon: Trees },
    { label: 'Total Trees Monitored', value: stats.totalTreesMonitored.toLocaleString('en-IN'), icon: HeartPulse },
    { label: 'Healthy Trees', value: stats.treesHealthy.toLocaleString('en-IN'), icon: CheckCircle2 },
    { label: 'Needs Attention / Not Surviving', value: `${stats.treesNeedsAttention} / ${stats.treesNotSurviving}`, icon: AlertTriangle },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--g9)]">Plantation Drive Progress Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--mu)]">
            Real-time SQL database progress across plantation drives, registered volunteers, monitored trees, and carbon offsets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('drives')}
            className="rounded-lg border border-[var(--g7)] px-3.5 py-2 text-xs font-semibold text-[var(--g7)] transition hover:bg-[var(--g1)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Drives &amp; Tree Monitoring
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="rounded-lg bg-[var(--g7)] px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Generate Reports
          </button>
        </div>
      </div>

      {/* 8-Card KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--mu)]">{item.label}</span>
                <Icon className="h-4 w-4 text-[var(--g7)]" />
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-[var(--g7)] tabular-nums">
                {item.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tree Condition Breakdown Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--mu)]">Healthy Trees</div>
            <div className="mt-1 text-2xl font-extrabold text-[#15803d] tabular-nums">{stats.treesHealthy}</div>
          </div>
          <CheckCircle2 className="h-6 w-6 text-[#15803d]" />
        </div>
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--mu)]">Trees Needing Attention</div>
            <div className="mt-1 text-2xl font-extrabold text-[#d97706] tabular-nums">{stats.treesNeedsAttention}</div>
          </div>
          <AlertTriangle className="h-6 w-6 text-[#d97706]" />
        </div>
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--mu)]">Trees Marked Not Surviving</div>
            <div className="mt-1 text-2xl font-extrabold text-[#dc2626] tabular-nums">{stats.treesNotSurviving}</div>
          </div>
          <XCircle className="h-6 w-6 text-[#dc2626]" />
        </div>
      </div>

      {/* Drive-wise Progress & Monitoring Summary */}
      <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[var(--tx)]">Drive-wise Plantation &amp; Tree Monitoring Summary</h3>
          <span className="text-xs text-[var(--mu)] font-mono">
            {stats.totalTreesRegistered} individual tree tag(s) tracked
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--bd)] text-[var(--mu)]">
                <th className="py-2 pr-3">Drive</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 pr-3 text-right">Volunteers</th>
                <th className="py-2 pr-3 text-right">Target Trees</th>
                <th className="py-2 pr-3 text-right">Monitored</th>
                <th className="py-2 text-right">Healthy / Attention / Dead</th>
              </tr>
            </thead>
            <tbody>
              {driveProgress.map((dp) => (
                <tr key={dp.id} className="border-b border-[var(--bd)]">
                  <td className="py-2.5 pr-3 font-semibold text-[var(--tx)]">
                    {dp.title} <span className="font-mono text-[var(--mu)]">({dp.drive_code})</span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono uppercase text-[var(--g7)]">{dp.status}</td>
                  <td className="py-2.5 pr-3 text-[var(--mu)]">{dp.location_name}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {dp.volunteer_count}/{dp.volunteer_capacity}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{dp.target_trees.toLocaleString()}</td>
                  <td className="py-2.5 pr-3 text-right font-mono font-semibold text-[var(--g7)] tabular-nums">
                    {dp.trees_monitored}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums">
                    {dp.healthy_trees} / {dp.attention_trees} / {dp.not_surviving_trees}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="text-base font-bold text-[var(--tx)]">Drive Monitored Trees Comparison</h3>
            <span className="text-xs text-[var(--mu)] font-mono">Trees tracked</span>
          </div>
          <BarChart
            labels={driveProgress.slice(0, 6).map((d) => d.drive_code)}
            values={driveProgress.slice(0, 6).map((d) => d.trees_registered)}
            unit="trees"
          />
        </div>

        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="text-base font-bold text-[var(--tx)]">Estimated Carbon Offset by Year</h3>
            <span className="text-xs text-[var(--mu)] font-mono">
              Total {(stats.estimatedCo2Kg / 1000).toFixed(1)} t CO2
            </span>
          </div>
          <LineTrendChart
            labels={yearlyCarbon.map((y) => y.year)}
            values={yearlyCarbon.map((y) => y.co2Kg)}
            unit="kg CO2"
          />
        </div>

        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="text-base font-bold text-[var(--tx)]">Monthly Plantation Volume</h3>
            <span className="text-xs text-[var(--mu)] font-mono">Trees planted</span>
          </div>
          <BarChart
            labels={monthlyPlantations.map((m) => m.month.slice(2))}
            values={monthlyPlantations.map((m) => m.trees)}
            unit="trees"
          />
        </div>

        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5 space-y-4">
          <h3 className="text-base font-bold text-[var(--tx)]">Portfolio Survival Health</h3>
          <HealthDistributionBar
            healthy={healthBreakdown.healthy}
            unhealthy={healthBreakdown.unhealthy}
            dead={healthBreakdown.dead}
          />
          <div className="space-y-2.5 pt-2 border-t border-[var(--bd)]">
            {survivalBySite.slice(0, 5).map((site) => (
              <div key={site.location}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-[var(--tx)] truncate pr-2">{site.location}</span>
                  <span className="font-mono text-[var(--mu)] tabular-nums shrink-0">{site.rate}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--g1)]">
                  <div style={{ width: `${site.rate}%` }} className="h-2 rounded-full bg-[#22c55e]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Plantation Map on Dashboard */}
      <section className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--g9)]">Live Plantation Map</h2>
            <p className="text-xs text-[var(--mu)]">
              Click any marker to inspect saved GPS coordinates, complete address, Google Maps link, and directions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="rounded-lg border border-[var(--g7)] px-3.5 py-2 text-xs font-semibold text-[var(--g7)] transition hover:bg-[var(--g1)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Full Map View
          </button>
        </div>
        <LiveMap locations={locations} drives={drives} heightClass="h-[380px]" />
      </section>

      {/* Persisted Trees & Uploaded Photographs */}
      {(trees.length > 0 || photos.length > 0) && (
        <section className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[var(--g9)]">Saved Trees &amp; Uploaded Field Photographs</h2>
              <p className="text-xs text-[var(--mu)]">
                All registered saplings and uploaded field photographs stored in the database.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('drives')}
              className="rounded-lg border border-[var(--g7)] px-3 py-1.5 text-xs font-semibold text-[var(--g7)] hover:bg-[var(--g1)] cursor-pointer"
            >
              View All in Drives &amp; Monitoring
            </button>
          </div>

          {trees.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {trees.map((t) => (
                <div key={t.id} className="overflow-hidden rounded-lg border border-[var(--bd)] bg-[var(--bg)] flex flex-col">
                  {(t.latest_photo_url || t.photo_url) && (
                    <img
                      src={t.latest_photo_url || t.photo_url || ''}
                      alt={t.tree_name}
                      referrerPolicy="no-referrer"
                      className="aspect-[16/9] w-full object-cover border-b border-[var(--bd)]"
                    />
                  )}
                  <div className="p-3 text-xs space-y-1">
                    <div className="font-mono text-[11px] text-[var(--mu)]">
                      {t.tree_uid} · <strong className="text-[var(--g7)]">{t.current_condition}</strong>
                    </div>
                    <div className="font-bold text-sm text-[var(--tx)]">{t.tree_name}</div>
                    <div className="text-[var(--mu)]">
                      {t.species} · {t.drive_title}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--mu)]">
                      {t.plantation_spot || t.location_name} · {t.planting_date}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {photos.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-[var(--bd)]">
              {photos.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-lg border border-[var(--bd)] bg-[var(--bg)]">
                  <img
                    src={p.file_url}
                    alt={p.caption || 'Plantation photo'}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="p-2.5 text-xs">
                    <div className="font-medium text-[var(--tx)]">{p.caption || 'Field site photograph'}</div>
                    <div className="text-[11px] text-[var(--mu)]">
                      {p.drive_title || p.location_name || 'GreenTrack 360'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
