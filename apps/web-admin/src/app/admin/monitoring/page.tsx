// Live Pilgrim Monitoring / Peta Live Jamaah — Admin Dashboard HajjTrack.
// Server component: auth + snapshot awal; realtime dikelola client component.

import { getLiveSnapshot } from '@/app/actions/monitoring';
import LiveMonitoring from './LiveMonitoring';

export const dynamic = 'force-dynamic';

export default async function MonitoringPage() {
  const snapshot = await getLiveSnapshot();

  if (!snapshot.success) {
    return (
      <div className="rounded-xl border border-error bg-error-container px-6 py-5 text-on-error-container" role="alert">
        <h1 className="text-title-md font-title-md font-bold">Live Monitoring tidak tersedia</h1>
        <p className="mt-1 text-body-sm">Gagal memuat data live: {snapshot.error}</p>
      </div>
    );
  }

  return <LiveMonitoring initial={snapshot.data} />;
}
