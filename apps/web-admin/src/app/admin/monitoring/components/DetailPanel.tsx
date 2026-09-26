'use client';

// Panel detail jamaah (kanan desktop / bottom sheet mobile).
// Mode SOS: header EMERGENCY ALERT + aksi ACKNOWLEDGE / CALL / NAVIGATE + riwayat audit.
// Mode normal: info perangkat/baterai/koneksi + riwayat lokasi.

import { memo, useEffect, useState } from 'react';
import { getIncidentAudit, logSosViewed } from '@/app/actions/monitoring';
import { batteryTier, formatClock, formatDuration, formatTimeAgo } from '../lib/status';
import type { AuditEntry, PilgrimLive } from '../lib/types';

interface Props {
  pilgrim: PilgrimLive;
  onClose: () => void;
  onAcknowledge: (incidentId: string) => Promise<{ success: boolean; error?: string }>;
  onResolve: (incidentId: string, note?: string) => Promise<{ success: boolean; error?: string }>;
  onOpenHistory: (jamaahId: string) => void;
}

function Field({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-outline-variant/60 last:border-0">
      <span className="text-[12px] text-on-surface-variant shrink-0">{label}</span>
      <span className={`text-right text-[13px] font-semibold ${tone ?? 'text-on-surface'}`}>{value}</span>
    </div>
  );
}

function batteryText(p: PilgrimLive): { text: string; cls: string } {
  if (p.battery === null || p.battery === undefined) return { text: 'Battery unknown', cls: 'text-on-surface-variant' };
  const tier = batteryTier(p.battery);
  if (tier === 'CRITICAL') return { text: `Battery Critical · ${p.battery}%`, cls: 'text-error font-bold' };
  if (tier === 'LOW') return { text: `Battery Low · ${p.battery}%`, cls: 'text-secondary font-bold' };
  return { text: `Battery Good · ${p.battery}%`, cls: 'text-tertiary' };
}

const AUDIT_LABEL: Record<string, string> = {
  view_sos: 'Dilihat oleh operator',
  acknowledge_sos: 'Diakui (acknowledge)',
  resolve_sos: 'Diselesaikan (resolve)',
};

/** Detak abnormal menurut rentang istirahat/aktif umum orang dewasa. */
function heartRateTone(bpm: number | null): { cls: string; warn: boolean } | null {
  if (bpm === null) return null;
  if (bpm < 50 || bpm > 120) return { cls: 'text-error font-bold', warn: true };
  if (bpm < 60 || bpm > 100) return { cls: 'text-secondary font-semibold', warn: false };
  return { cls: 'text-on-surface', warn: false };
}

function formatSteps(steps: number | null): string {
  if (steps === null) return '—';
  return steps.toLocaleString('id-ID');
}

function DetailPanelBase({ pilgrim, onClose, onAcknowledge, onResolve, onOpenHistory }: Props) {
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState<'ack' | 'resolve' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [showResolve, setShowResolve] = useState(false);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [auditLoaded, setAuditLoaded] = useState(false);

  const sos = pilgrim.sos;
  const isSos = Boolean(sos);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Catat akses emergency (viewed) + muat audit trail ketika panel SOS terbuka.
  useEffect(() => {
    if (!sos) return;
    let cancelled = false;
    void logSosViewed(sos.incidentId, pilgrim.id);
    void getIncidentAudit(sos.incidentId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        setAudit(res.entries);
        setAuditLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sos?.incidentId]);

  useEffect(() => {
    setError(null);
    setShowResolve(false);
    setNote('');
  }, [pilgrim.id]);

  const batt = batteryText(pilgrim);
  const connText =
    pilgrim.connection === 'ONLINE'
      ? 'Online'
      : pilgrim.connection === 'STALE'
        ? 'Stale (koneksi lemah)'
        : pilgrim.connection === 'OFFLINE'
          ? 'Offline'
          : 'Tidak diketahui';

  const ack = async () => {
    if (!sos) return;
    setBusy('ack');
    setError(null);
    const res = await onAcknowledge(sos.incidentId);
    setBusy(null);
    if (!res.success) setError(res.error ?? 'Gagal mengakui SOS');
  };

  const doResolve = async () => {
    if (!sos) return;
    setBusy('resolve');
    setError(null);
    const res = await onResolve(sos.incidentId, note);
    setBusy(null);
    if (!res.success) setError(res.error ?? 'Gagal menyelesaikan SOS');
    else setShowResolve(false);
  };

  const navigateUrl =
    pilgrim.lat !== null && pilgrim.lng !== null
      ? `https://www.google.com/maps?q=${pilgrim.lat},${pilgrim.lng}`
      : null;

  return (
    <aside
      role="dialog"
      aria-label={`Detail jamaah ${pilgrim.name}`}
      className={`fixed z-[85] flex max-h-[72vh] w-full flex-col overflow-hidden rounded-t-2xl border shadow-[0_-8px_24px_rgba(0,0,0,0.18)] lg:absolute lg:inset-y-0 lg:right-0 lg:left-auto lg:top-0 lg:h-full lg:max-h-none lg:w-[380px] lg:rounded-none lg:rounded-l-2xl ${
        isSos
          ? 'inset-x-0 bottom-0 border-error lg:border-l-error'
          : 'inset-x-0 bottom-0 border-outline-variant bg-surface-container-lowest lg:border-l'
      } ${!isSos ? '' : 'bg-surface-container-lowest'}`}
    >
      {/* Header */}
      <div
        className={`flex items-center gap-2 px-4 py-3 ${
          isSos ? 'bg-error text-on-error' : 'border-b border-outline-variant bg-surface-container-low'
        }`}
      >
        {isSos && (
          <span className="text-[16px] leading-none sos-blink" aria-hidden="true">🔴</span>
        )}
        <div className="min-w-0 flex-1">
          {isSos ? (
            <>
              <div className="flex items-center gap-2">
                <span className="font-bold text-body-sm">EMERGENCY ALERT</span>
                <span className="rounded bg-on-error px-1.5 py-0.5 text-[10px] font-bold text-error">
                  {sos!.status === 'ACTIVE' ? 'SOS ACTIVE' : 'SOS ACKNOWLEDGED'}
                </span>
              </div>
              <div className="truncate text-[11px] opacity-90">
                {pilgrim.name} · Durasi {formatDuration(sos!.triggeredAt, now)}
              </div>
            </>
          ) : (
            <>
              <div className="font-bold text-body-sm text-on-surface">Detail Jamaah</div>
              <div className="truncate text-[11px] text-on-surface-variant">{pilgrim.name}</div>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel detail"
          className={`rounded-full p-1.5 focus-visible:outline focus-visible:outline-2 ${
            isSos ? 'hover:bg-on-error/20' : 'hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <Field label="Nama" value={pilgrim.name} />
        <Field label="Jamaah ID" value={pilgrim.registrationNumber ?? '—'} />
        <Field label="Device" value={pilgrim.deviceId ?? 'Belum terpasang'} />
        <Field label="Battery" value={batt.text} tone={batt.cls} />
        {pilgrim.battery !== null && pilgrim.battery !== undefined && pilgrim.battery <= 10 && (
          <p className="py-1 text-[11px] font-bold text-error">Segera lakukan pengecekan perangkat</p>
        )}
        <Field
          label="Connection"
          value={connText}
          tone={
            pilgrim.connection === 'ONLINE'
              ? 'text-tertiary'
              : pilgrim.connection === 'STALE'
                ? 'text-secondary'
                : 'text-on-surface-variant'
          }
        />
        <Field
          label="Lokasi"
          value={
            pilgrim.lat !== null && pilgrim.lng !== null
              ? `${pilgrim.lat.toFixed(5)}, ${pilgrim.lng.toFixed(5)}`
              : 'Location unavailable'
          }
          tone={pilgrim.lat === null ? 'text-on-surface-variant' : undefined}
        />
        {pilgrim.locationName && <Field label="Nama tempat" value={pilgrim.locationName} />}
        <Field label="Last update" value={formatTimeAgo(pilgrim.lastSeenAt, now)} />

        {/* Vital gelang — data nyata dari iot_devices.heart_rate/steps/vitals_at */}
        <div className="mt-3 rounded-lg border border-outline-variant bg-surface-container-low p-3">
          <h4 className="font-label-md text-label-md uppercase text-on-surface-variant">Vital</h4>
          {pilgrim.heartRate === null && pilgrim.steps === null ? (
            <p className="mt-1 text-[11px] text-on-surface-variant">
              Gelang tidak mengirim data vital {`(atau kolom heart_rate/steps belum ada — jalankan "supabase db push").`}
            </p>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className="rounded-md bg-surface-container-lowest px-2 py-1.5">
                <div className="flex items-center gap-1 text-[10px] uppercase opacity-70">
                  <span className="material-symbols-outlined text-[13px] text-error">favorite</span>
                  Detak Jantung
                </div>
                {heartRateTone(pilgrim.heartRate) ? (
                  <div className={`mt-0.5 text-[15px] font-bold tabular-nums ${heartRateTone(pilgrim.heartRate)!.cls}`}>
                    {pilgrim.heartRate ?? '—'}{' '}
                    <span className="text-[10px] font-normal opacity-70">bpm</span>
                  </div>
                ) : (
                  <div className="mt-0.5 text-[15px] text-on-surface-variant">—</div>
                )}
              </div>
              <div className="rounded-md bg-surface-container-lowest px-2 py-1.5">
                <div className="flex items-center gap-1 text-[10px] uppercase opacity-70">
                  <span className="material-symbols-outlined text-[13px] text-primary">footprint</span>
                  Langkah Hari Ini
                </div>
                <div className="mt-0.5 text-[15px] font-bold tabular-nums text-on-surface">
                  {formatSteps(pilgrim.steps)}
                </div>
              </div>
              {pilgrim.vitalsAt && (
                <p className="col-span-2 text-[10px] text-on-surface-variant">
                  Dibaca {formatTimeAgo(new Date(pilgrim.vitalsAt).getTime(), now)}
                </p>
              )}
              {heartRateTone(pilgrim.heartRate)?.warn && (
                <p className="col-span-2 rounded bg-error-container px-2 py-1 text-[11px] font-bold text-on-error-container">
                  Detak jantung di luar rentang normal — pertimbangkan pengecekan kondisi jamaah.
                </p>
              )}
            </div>
          )}
        </div>

        {isSos && (
          <>
            <div className="mt-3 rounded-lg bg-error-container p-3 text-on-error-container">
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div>
                  <div className="text-[10px] uppercase opacity-70">SOS activated</div>
                  <div className="font-bold">{formatClock(sos!.triggeredAt)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase opacity-70">Duration</div>
                  <div className="font-bold tabular-nums">{formatDuration(sos!.triggeredAt, now)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase opacity-70">Status</div>
                  <div className="font-bold">{sos!.status === 'ACTIVE' ? 'ACTIVE' : 'ACKNOWLEDGED'}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase opacity-70">Acknowledge</div>
                  <div className="font-bold">
                    {sos!.acknowledgedAt ? formatClock(sos!.acknowledgedAt) : 'Belum diakui'}
                  </div>
                </div>
              </div>
            </div>

            {/* Riwayat aksi emergency */}
            <div className="mt-3">
              <h4 className="font-label-md text-label-md uppercase text-on-surface-variant">Riwayat SOS</h4>
              {!auditLoaded ? (
                <p className="text-[11px] text-on-surface-variant">Memuat riwayat…</p>
              ) : audit.length === 0 ? (
                <p className="text-[11px] text-on-surface-variant">Belum ada riwayat aksi.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {audit.map((a) => (
                    <li key={a.id} className="rounded bg-surface-container-low px-2 py-1 text-[11px]">
                      <span className="font-semibold text-on-surface">{AUDIT_LABEL[a.action] ?? a.action}</span>
                      <span className="text-on-surface-variant"> — {a.user_name ?? 'Sistem'}</span>
                      <span className="block text-[10px] text-on-surface-variant">{formatClock(a.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        {error && (
          <div className="mt-3 rounded-lg border border-error bg-error-container px-3 py-2 text-[12px] text-on-error-container" role="alert">
            {error}
          </div>
        )}

        {showResolve && isSos && (
          <div className="mt-3 rounded-lg border border-outline-variant p-3">
            <label className="text-[12px] text-on-surface-variant">
              Catatan penyelesaian (opsional)
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 text-body-sm focus:border-primary focus:outline-none"
                placeholder="Contoh: jamaah ditemukan, kondisi stabil"
              />
            </label>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="pm-btn pm-btn--primary"
                disabled={busy === 'resolve'}
                onClick={doResolve}
              >
                {busy === 'resolve' ? 'Menyimpan…' : 'Konfirmasi Resolve'}
              </button>
              <button type="button" className="pm-btn pm-btn--ghost" onClick={() => setShowResolve(false)}>
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Aksi */}
      <div className="border-t border-outline-variant bg-surface-container-low p-3 space-y-2">
        {isSos && sos!.status === 'ACTIVE' && (
          <button
            type="button"
            className="w-full rounded-lg bg-error px-4 py-2.5 text-body-sm font-bold text-on-error hover:opacity-90 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error"
            onClick={ack}
            disabled={busy === 'ack'}
          >
            {busy === 'ack' ? 'Mengirim…' : 'ACKNOWLEDGE SOS'}
          </button>
        )}
        {isSos && sos!.status === 'ACKNOWLEDGED' && !showResolve && (
          <button
            type="button"
            className="w-full rounded-lg border border-primary px-4 py-2.5 text-body-sm font-bold text-primary hover:bg-primary-container/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            onClick={() => setShowResolve(true)}
          >
            RESOLVE SOS
          </button>
        )}
        <div className="flex gap-2">
          <a
            href={pilgrim.phone ? `tel:${pilgrim.phone}` : undefined}
            aria-disabled={!pilgrim.phone}
            className={`pm-btn flex-1 ${pilgrim.phone ? 'pm-btn--ghost' : 'pm-btn--ghost opacity-50 pointer-events-none'}`}
            title={pilgrim.phone ?? 'Nomor telepon tidak tersedia'}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">call</span>
            CALL JAMAAH
          </a>
          <a
            href={navigateUrl ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!navigateUrl}
            className={`pm-btn flex-1 ${navigateUrl ? 'pm-btn--ghost' : 'pm-btn--ghost opacity-50 pointer-events-none'}`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">navigation</span>
            NAVIGATE
          </a>
        </div>
        <button type="button" className="pm-btn pm-btn--primary w-full" onClick={() => onOpenHistory(pilgrim.id)}>
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">route</span>
          Lihat Riwayat Lokasi
        </button>
      </div>
    </aside>
  );
}

const DetailPanel = memo(DetailPanelBase);
export default DetailPanel;
