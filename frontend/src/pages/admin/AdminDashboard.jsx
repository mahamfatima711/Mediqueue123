import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CalendarDays, Users, Activity } from "lucide-react";
import Card, { StatCard } from "../../components/ui/Card";
import { LineChartCard } from "../../components/charts/ChartCards";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import Button from "../../components/ui/Button";
import adminService from "../../services/adminService";
import departmentService from "../../services/departmentService";
import { formatDate, formatStamp } from "../../utils/date";
import { percent } from "../../utils/format";
import { errorMessage } from "../../utils/format";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [audit, setAudit] = useState([]);
  const [departments, setDepartments] = useState([]);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [s, a, trail, depts] = await Promise.all([
        adminService.stats(),
        adminService.analytics({ period: "monthly" }),
        adminService.listAudit({ limit: 8 }),
        departmentService.listDepartments(),
      ]);
      setStats(s); setAnalytics(a); setAudit(trail.audit || []); setDepartments(depts || []);
    } catch (err) {
      setError(errorMessage(err, "Could not load the admin dashboard."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const topDepartments = [...(analytics?.utilization || [])]
    .sort((a, b) => (b.scheduledCapacityMinutes || 0) - (a.scheduledCapacityMinutes || 0)).slice(0, 5);
  const busyDoctors = [...(analytics?.workload || [])]
    .sort((a, b) => b.booked - a.booked).slice(0, 5);

  return (
    <div>
      <PageHeader title="Hospital overview" subtitle="Live counts, department utilization, doctor workload, and recent system activity."
        actions={<Link to="/admin/reports"><Button size="sm" variant="secondary">Generate report</Button></Link>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Patients" value={stats?.users?.patients} icon={Users} tone="blue" />
        <StatCard label="Doctors" value={stats?.users?.doctors} icon={Activity} tone="purple" />
        <StatCard label="Departments" value={stats?.departments} icon={Building2} tone="gray" />
        <StatCard label="Today's appointments" value={stats?.appointments?.today} icon={CalendarDays} tone="amber" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Completed visits" value={stats?.appointments?.completed} tone="green" />
        <StatCard label="Waiting now" value={stats?.todayQueue?.waiting} tone="amber" />
        <StatCard label="No-shows (all time)" value={stats?.appointments?.noShows} tone="red" />
        <StatCard label="Completion rate (month)" value={percent(analytics?.rates?.completionPercent)} tone="green" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Appointment trend" subtitle="Monthly series across the hospital.">
          <LineChartCard data={analytics?.trend || []} xKey="date"
            lines={[{ key: "total", label: "Booked" }, { key: "completed", label: "Completed" }, { key: "noShows", label: "No-shows" }]} />
        </Card>

        <Card title="Walk-in vs scheduled mix">
          <div className="grid gap-4 text-sm text-gray-700">
            <p>Online bookings this month: <strong>{analytics?.sourceMix?.online ?? 0}</strong></p>
            <p>Walk-in registrations this month: <strong>{analytics?.sourceMix?.walkIn ?? 0}</strong></p>
            <p>Average waiting time: <strong>{analytics?.waitingTime?.overall?.averageMinutes ?? "—"} min</strong></p>
            <p>Average consultation length: <strong>{analytics?.waitingTime?.averageConsultationMinutes ?? "—"} min</strong></p>
            <p>Feedback average: <strong>{analytics?.feedback?.average ?? "—"} ({analytics?.feedback?.count ?? 0} responses)</strong></p>
          </div>
        </Card>

        <Card title="Department utilization" subtitle="Top departments by scheduled capacity."
          actions={<Link to="/admin/analytics"><Button size="sm" variant="ghost">Full analytics</Button></Link>}>
          <ul className="space-y-2 text-sm">
            {topDepartments.map((row) => (
              <li key={row.departmentId} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                <span className="font-semibold text-gray-800">{row.name}</span>
                <span className="text-xs text-gray-500">{percent(row.utilizationPercent)} · {row.deliveredMinutes}/{row.scheduledCapacityMinutes} min</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Doctor workload" subtitle="Top five by booked visits this month."
          actions={<Link to="/admin/doctors"><Button size="sm" variant="ghost">Manage doctors</Button></Link>}>
          <ul className="space-y-2 text-sm">
            {busyDoctors.map((row) => (
              <li key={row.doctorId} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                <span className="font-semibold text-gray-800">{row.name}</span>
                <span className="text-xs text-gray-500">{row.booked} booked · {row.completed} done · {row.noShows} no-shows</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-4" title="Recent system activity" subtitle="Latest audited actions."
        actions={<Link to="/admin/audit"><Button size="sm" variant="ghost">Open audit trail</Button></Link>}>
        <ul className="divide-y divide-gray-100 text-sm">
          {audit.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="font-semibold text-gray-800">{row.entity} · {row.action}</span>
              <span className="text-xs text-gray-500">{row.actorRole} #{row.actorUserId ?? "system"} · {formatStamp(row.createdAt)}</span>
            </li>
          ))}
          {audit.length === 0 && <li className="py-4 text-center text-xs text-gray-400">No audit rows yet.</li>}
        </ul>
      </Card>

      <p className="mt-4 text-[11px] text-gray-400">Overview generated {formatDate(new Date().toISOString())} from live operational tables.</p>
    </div>
  );
}
