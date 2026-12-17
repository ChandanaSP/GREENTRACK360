import React, { useEffect, useState } from 'react';
import { CloudUpload, ExternalLink, FileSpreadsheet, FileText, FolderOpen, Save } from 'lucide-react';
import { api, getAuthToken } from '../api';
import { LocationSite, PhotoItem, PlantationDrive, PublicConfig, ReportData, User } from '../types';

interface ReportsPageProps {
  user: User | null;
  config: PublicConfig | null;
  drives: PlantationDrive[];
  locations: LocationSite[];
  photos: PhotoItem[];
}

export function ReportsPage({ user, config, drives, locations, photos }: ReportsPageProps) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [driveId, setDriveId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [reportTitle, setReportTitle] = useState('GreenTrack 360 Plantation Report');
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [driveStatus, setDriveStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);
  const [showDriveModal, setShowDriveModal] = useState(false);

  const canManageReports = user?.role === 'admin';

  const queryString = () => {
    const p = new URLSearchParams();
    if (dateFrom) p.set('date_from', dateFrom);
    if (dateTo) p.set('date_to', dateTo);
    if (driveId) p.set('drive_id', driveId);
    if (locationId) p.set('location_id', locationId);
    if (reportTitle) p.set('title', reportTitle);
    return p.toString();
  };

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = queryString();
      const data = await api.get<ReportData>(`/api/reports${qs ? `?${qs}` : ''}`);
      setReport(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [dateFrom, dateTo, driveId, locationId]);

  const handleSaveSnapshot = async (): Promise<number | null> => {
    if (!canManageReports) {
      setError('Sign in as Admin to save report snapshots.');
      return null;
    }
    setError(null);
    try {
      const res = await api.post<{ report: { id: number } }>('/api/reports', {
        title: reportTitle,
        date_from: dateFrom || null,
        date_to: dateTo || null,
        drive_id: driveId ? Number(driveId) : null,
        location_id: locationId ? Number(locationId) : null,
        format: 'combined',
      });
      await loadReports();
      setDriveStatus('Report snapshot saved to SQL database.');
      return res.report.id;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  };

  const ensureDriveFolder = async (token: string, name: string, parentId?: string): Promise<string> => {
    const safeName = name.replace(/'/g, "\\'");
    const qParts = [`name='${safeName}'`, `mimeType='application/vnd.google-apps.folder'`, 'trashed=false'];
    if (parentId) qParts.push(`'${parentId}' in parents`);
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(qParts.join(' and '))}&fields=files(id,name)`;
    const searchRes = await fetch(searchUrl, { headers: { Authorization: `Bearer ${token}` } });
    const searchJson = await searchRes.json();
    if (searchJson.files?.[0]?.id) return searchJson.files[0].id;

    const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        mimeType: 'application/vnd.google-apps.folder',
        ...(parentId ? { parents: [parentId] } : {}),
      }),
    });
    const created = await createRes.json();
    if (!created.id) throw new Error(created.error?.message || 'Failed to create Google Drive folder.');
    return created.id;
  };

  const uploadBlobToDrive = async (
    token: string,
    folderId: string,
    fileName: string,
    mimeType: string,
    blob: Blob
  ): Promise<{ id: string; webViewLink: string }> => {
    const boundary = 'gt360_drive_boundary_' + Date.now();
    const metadata = JSON.stringify({ name: fileName, parents: [folderId] });
    const metaPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`;
    const fileHeader = `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`;
    const endPart = `\r\n--${boundary}--`;
    const multipartBody = new Blob([metaPart, fileHeader, blob, endPart]);

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );
    const json = await res.json();
    if (!res.ok || !json.id) {
      throw new Error(json.error?.message || 'Google Drive upload failed.');
    }
    return {
      id: json.id,
      webViewLink: json.webViewLink || `https://drive.google.com/file/d/${json.id}/view`,
    };
  };

  const performDriveUpload = async (token: string, format: 'pdf' | 'excel') => {
    setDriveStatus(`Organizing drive folder and uploading ${format.toUpperCase()} to Google Drive...`);
    setError(null);
    try {
      const savedId = await handleSaveSnapshot();
      const rootFolderId = await ensureDriveFolder(token, 'GreenTrack 360 Reports');
      const selectedDrive = drives.find((d) => String(d.id) === driveId);
      const driveFolderName = selectedDrive
        ? `${selectedDrive.drive_date} - ${selectedDrive.title}`
        : 'All Drives Summary';
      const driveFolderId = await ensureDriveFolder(token, driveFolderName, rootFolderId);

      const endpoint = format === 'pdf' ? '/api/reports/export/pdf' : '/api/reports/export/excel';
      const fileRes = await fetch(`${endpoint}?${queryString()}`);
      if (!fileRes.ok) throw new Error('Failed to generate report file for Drive upload.');
      const blob = await fileRes.blob();

      const stamp = new Date().toISOString().slice(0, 10);
      const fileName =
        format === 'pdf'
          ? `GreenTrack360_${driveFolderName.replace(/\s+/g, '_')}_${stamp}.pdf`
          : `GreenTrack360_${driveFolderName.replace(/\s+/g, '_')}_${stamp}.xlsx`;
      const mimeType =
        format === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      const uploaded = await uploadBlobToDrive(token, driveFolderId, fileName, mimeType, blob);

      if (savedId) {
        await api.post(`/api/reports/${savedId}/drive`, {
          drive_file_id: uploaded.id,
          drive_folder_id: driveFolderId,
          drive_web_link: uploaded.webViewLink,
        });
      }
      await loadReports();
      setDriveStatus(`Uploaded ${fileName} to Google Drive folder "${driveFolderName}".`);
    } catch (err) {
      setError((err as Error).message);
      setDriveStatus(null);
    }
  };

  const handleUploadToDriveClick = async (format: 'pdf' | 'excel') => {
    if (!canManageReports) {
      setError('Sign in as Admin to upload reports to Google Drive.');
      return;
    }
    if (driveAccessToken) {
      await performDriveUpload(driveAccessToken, format);
      return;
    }
    const clientId = config?.googleClientId;
    if (!clientId) {
      setShowDriveModal(true);
      return;
    }
    // Load Google Identity Services token client dynamically when configured
    const g = (window as any).google;
    if (g?.accounts?.oauth2) {
      const client = g.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/drive.file',
        callback: async (resp: any) => {
          if (resp.access_token) {
            setDriveAccessToken(resp.access_token);
            await performDriveUpload(resp.access_token, format);
          } else {
            setError('Google Drive authorization was cancelled.');
          }
        },
      });
      client.requestAccessToken();
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => handleUploadToDriveClick(format);
      document.head.appendChild(script);
    }
  };

  const handleDownloadCarbonReport = async (format: 'pdf' | 'excel') => {
    setError(null);
    try {
      const token = getAuthToken();
      const endpoint =
        format === 'pdf' ? '/api/carbon/reports/export/pdf' : '/api/carbon/reports/export/excel';
      const res = await fetch(endpoint, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `Failed to export carbon ${format.toUpperCase()} report.`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        format === 'pdf'
          ? 'GreenTrack360_Carbon_Offset_Report.pdf'
          : 'GreenTrack360_Carbon_Offset_Report.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filteredPhotos = photos.filter((p) => {
    if (driveId && Number(p.drive_id) !== Number(driveId)) return false;
    if (locationId && Number(p.location_id) !== Number(locationId)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--g9)]">Plantation Reports &amp; Drive Export</h1>
          <p className="mt-1 text-sm text-[var(--mu)]">
            Filter verified database records, download PDF &amp; Excel reports, inspect site photographs, and sync to Google Drive.
          </p>
        </div>
      </div>

      {/* Filters & Export Toolbar */}
      <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs text-[var(--mu)] mb-1">Report Title</label>
            <input
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--mu)] mb-1">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--mu)] mb-1">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--mu)] mb-1">Filter by Drive</label>
            <select
              value={driveId}
              onChange={(e) => setDriveId(e.target.value)}
              className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs"
            >
              <option value="">All Drives</option>
              {drives.map((drv) => (
                <option key={drv.id} value={drv.id}>
                  {drv.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--mu)] mb-1">Filter by Location</label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs"
            >
              <option value="">All Locations</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--bd)] pt-3">
          <a
            href={`/api/reports/export/pdf?${queryString()}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--g7)] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5" />
            Download PDF Report
          </a>
          <a
            href={`/api/reports/export/excel?${queryString()}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--g7)] px-4 py-2 text-xs font-semibold text-[var(--g7)] hover:bg-[var(--g1)] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Download Excel (.xlsx)
          </a>
          {canManageReports && (
            <>
              <button
                type="button"
                onClick={() => handleDownloadCarbonReport('pdf')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--g7)] px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                Carbon Offset PDF
              </button>
              <button
                type="button"
                onClick={() => handleDownloadCarbonReport('excel')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--g7)] px-3.5 py-2 text-xs font-semibold text-[var(--g7)] hover:bg-[var(--g1)] whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Carbon Offset Excel
              </button>
              <button
                type="button"
                onClick={handleSaveSnapshot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bd)] px-3.5 py-2 text-xs font-semibold text-[var(--tx)] hover:bg-[var(--g1)] whitespace-nowrap cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                Save Report Snapshot
              </button>
              <button
                type="button"
                onClick={() => handleUploadToDriveClick('pdf')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap cursor-pointer"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                Upload PDF to Google Drive
              </button>
              <button
                type="button"
                onClick={() => handleUploadToDriveClick('excel')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#14532d] px-4 py-2 text-xs font-semibold text-[var(--g9)] hover:bg-[var(--g1)] whitespace-nowrap cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Upload Excel to Google Drive
              </button>
            </>
          )}
        </div>
      </div>

      {driveStatus && (
        <div className="rounded-lg border border-emerald-300 bg-[var(--g1)] px-4 py-2.5 text-xs font-medium text-[var(--g9)]">
          {driveStatus}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading || !report ? (
        <div className="h-40 animate-pulse rounded-xl border border-[var(--bd)] bg-[var(--card)]" />
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4">
              <div className="text-xs text-[var(--mu)]">Trees Planted</div>
              <div className="mt-1 text-2xl font-extrabold text-[var(--g7)] tabular-nums">
                {report.summary.totalTreesPlanted.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4">
              <div className="text-xs text-[var(--mu)]">Survival Rate</div>
              <div className="mt-1 text-2xl font-extrabold text-[var(--g7)] tabular-nums">
                {report.summary.survivalRate.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4">
              <div className="text-xs text-[var(--mu)]">Est. CO2 Absorbed</div>
              <div className="mt-1 text-2xl font-extrabold text-[var(--g7)] tabular-nums">
                {(report.summary.estimatedCo2Kg / 1000).toFixed(2)} t
              </div>
            </div>
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-4">
              <div className="text-xs text-[var(--mu)]">Drives Included</div>
              <div className="mt-1 text-2xl font-extrabold text-[var(--g7)] tabular-nums">
                {report.drives.length}
              </div>
            </div>
          </div>

          {/* Drive & Volunteer Breakdown */}
          <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
            <h3 className="text-base font-bold text-[var(--tx)] mb-3">Plantation Drive &amp; Volunteer Breakdown</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--bd)] text-[var(--mu)]">
                    <th className="py-2 pr-3">Drive</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Location</th>
                    <th className="py-2 pr-3 text-right">Target</th>
                    <th className="py-2 pr-3 text-right">Monitored Trees</th>
                    <th className="py-2">Volunteers</th>
                  </tr>
                </thead>
                <tbody>
                  {report.drives.map((drv) => (
                    <tr key={drv.id} className="border-b border-[var(--bd)]">
                      <td className="py-2.5 pr-3 font-semibold text-[var(--tx)]">{drv.title}</td>
                      <td className="py-2.5 pr-3 font-mono text-[var(--mu)]">{drv.drive_date}</td>
                      <td className="py-2.5 pr-3 text-[var(--tx)]">{drv.location_name}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                        {Number(drv.target_trees).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono font-semibold text-[var(--g7)] tabular-nums">
                        {Number(drv.trees_monitored || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 text-[var(--mu)]">
                        {drv.volunteer_count} {drv.volunteers ? `(${drv.volunteers})` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Plantation Photographs */}
          <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
            <h3 className="text-base font-bold text-[var(--tx)] mb-3">Verified Plantation Photographs</h3>
            {filteredPhotos.length === 0 ? (
              <p className="text-sm text-[var(--mu)]">No photographs match the selected event or location filter.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPhotos.map((p) => (
                  <div key={p.id} className="overflow-hidden rounded-lg border border-[var(--bd)]">
                    <img
                      src={p.file_url}
                      alt={p.caption || 'Plantation site photo'}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="p-3 text-xs space-y-0.5">
                      <div className="font-semibold text-[var(--tx)]">{p.location_name || 'Plantation Site'}</div>
                      <div className="text-[var(--mu)]">{p.caption}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Reports & Google Drive Links */}
          {report.savedReports.length > 0 && (
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-5">
              <h3 className="text-base font-bold text-[var(--tx)] mb-3">Saved Reports &amp; Google Drive Archive</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--bd)] text-[var(--mu)]">
                      <th className="py-2 pr-3">Code</th>
                      <th className="py-2 pr-3">Title</th>
                      <th className="py-2 pr-3">Trees</th>
                      <th className="py-2 pr-3">Generated By</th>
                      <th className="py-2">Google Drive Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.savedReports.map((sr) => (
                      <tr key={sr.id} className="border-b border-[var(--bd)]">
                        <td className="py-2 pr-3 font-mono font-semibold">{sr.report_code}</td>
                        <td className="py-2 pr-3">{sr.title}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{sr.total_trees.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-[var(--mu)]">{sr.generated_by_name || 'Staff'}</td>
                        <td className="py-2">
                          {sr.drive_web_link ? (
                            <a
                              href={sr.drive_web_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[var(--g7)] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Open in Google Drive
                            </a>
                          ) : (
                            <span className="text-[var(--mu)]">Saved locally in SQL</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {showDriveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--bd)] bg-[var(--card)] p-6 space-y-3">
            <h3 className="text-lg font-bold text-[var(--tx)]">Google Drive OAuth Setup Required</h3>
            <p className="text-xs text-[var(--mu)] leading-relaxed">
              To upload PDF and Excel reports directly into event-wise Google Drive folders, configure{' '}
              <code className="font-mono text-[var(--tx)]">VITE_GOOGLE_CLIENT_ID</code> in your environment secrets using a Google Cloud OAuth 2.0 Web Client ID with the{' '}
              <code className="font-mono text-[var(--tx)]">drive.file</code> scope enabled. Full step-by-step setup instructions are included in the downloadable project ZIP README.
            </p>
            <p className="text-xs text-[var(--mu)]">
              Meanwhile, you can download the generated PDF and Excel files immediately using the Download buttons.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDriveModal(false)}
                className="rounded-lg bg-[var(--g7)] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
