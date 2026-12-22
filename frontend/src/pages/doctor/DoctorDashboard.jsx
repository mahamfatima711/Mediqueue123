import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock, Users, AlertTriangle } from "lucide-react";
import Card, { StatCard } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import Button from "../../components/ui/Button";
import doctorService from "../../services/doctorService";
import queueService from "../../services/queueService";
import { APPOINTMENT_STATUS } from "../../utils/constants";
import { formatDate, formatTime, todayLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";
import useQueueLive from "../../hooks/useQueueLive";

export default function DoctorDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [workload, setWorkload] = useState(null);
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [board, setBoard] = useState(null);

  const load = async () => {
    try {
      const prof = await doctorService.myProfile();
      setProfile(prof.doctor);
      setSchedule(prof.schedule || []);
      setWorkload(await doctorService.myWorkload());
      setTodayAppointments(await doctorService.dailyAppointments(todayLocal()));
      setBoard(await queueService.forDoctor(prof.doctor.id));
    } catch (err) {
      setError(errorMessage(err, "Could not load your dashboard."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useQueueLive({ room: profile ? `doctor:${profile.id}` : null, onEvent: load });

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const stats = board?.stats || { waiting: 0, inConsultation: 0, completed: 0, noShow: 0, called: 0, total: 0 };
  const current = (board?.queue || []).find((e) => e.status === "in_consultation") || null;
  const next = (board?.queue || []).find((e) => e.status === "waiting") || null;

  return (
    <div>
      <PageHeader title={`Dr. ${profile?.user?.name}`} subtitle={`${profile?.department?.name || "General"} · consultation length ${profile?.consultationDurationMinutes || 30} minutes`}
        actions={<Link to="/doctor/schedule"><Button size="sm" variant="secondary">Manage schedule</Button></Link>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's appointments" value={todayAppointments.length} icon={CalendarDays} tone="blue" />
        <StatCard label="Waiting patients" value={stats.waiting} icon={Users} tone="amber" />
        <StatCard label="Completed visits" value={stats.completed} icon={Clock} tone="green" />
        <StatCard label="No-shows today" value={stats.noShow} icon={AlertTriangle} tone="red" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Today's appointments"
          actions={<Link to="/doctor/appointments"><Button size="sm" variant="ghost">Open list</Button></Link>}>
          {todayAppointments.length === 0 && <EmptyState title="No appointments today" />}
          <ul className="space-y-2">
            {todayAppointments.map((appointment) => (
              <li key={appointment.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{appointment.patient?.user?.name}</p>
                  <p className="text-xs text-gray-500">{formatTime(appointment.appointmentTime)} · {appointment.source === "walk_in" ? "Walk-in" : "Online"}{appointment.followUpOfId ? " · follow-up" : ""}</p>
                </div>
                <StatusBadge status={appointment.status} map={APPOINTMENT_STATUS} />
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card title="Current consultation">
            {current ? (
              <div className="rounded-lg border border-purple-200 bg-purple-50 p-4">
                <p className="text-xs font-semibold uppercase text-purple-700">Token #{current.tokenNumber}</p>
                <p className="mt-1 text-sm font-bold text-gray-900">{current.appointment?.patient?.user?.name}</p>
                <Link to={`/doctor/consultations/${current.appointment?.id}`} className="mt-3 inline-block text-xs font-semibold text-purple-700 underline">
                  Open consultation workspace
                </Link>
              </div>
            ) : <EmptyState title="No patient in consultation" />}
          </Card>

          <Card title="Next patient">
            {next ? (
              <div>
                <p className="text-sm font-bold text-gray-900">Token #{next.tokenNumber} · {next.appointment?.patient?.user?.name}</p>
                <p className="mt-1 text-xs text-gray-500">Est. wait {next.waitingMinutes} min · {next.patientsAhead} ahead</p>
                <Link to="/doctor/queue"><Button className="mt-3 w-full" size="sm">Open queue board</Button></Link>
              </div>
            ) : <EmptyState title="Queue is empty" />}
          </Card>

          <Card title="Weekly availability">
            {schedule.length === 0 && <EmptyState title="No schedule configured" hint="Add weekly windows so patients can book." />}
            <ul className="space-y-1 text-xs text-gray-600">
              {schedule.map((row) => (
                <li key={row.id} className="flex justify-between rounded border border-gray-100 px-3 py-1.5">
                  <span>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][row.weekday]}</span>
                  <span>{String(row.fromTime).slice(0, 5)} – {String(row.toTime).slice(0, 5)}</span>
                </li>
              ))}
            </ul>
          </Card>

          {workload && (
            <Card title="Workload summary">
              <div className="space-y-1 text-xs text-gray-600">
                <p>All-time visits: <strong>{workload.allTime.total}</strong></p>
                <p>Completed: <strong>{workload.allTime.completed}</strong></p>
                <p>No-shows: <strong>{workload.allTime.noShows}</strong></p>
                <p>Rating: <strong>{workload.rating?.count ? `${workload.rating.average} (${workload.rating.count})` : "—"}</strong></p>
                <p className="text-gray-400">Updated {formatDate(todayLocal())}</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
