import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock, Pill, Star } from "lucide-react";
import Card, { StatCard } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { Spinner, EmptyState, ErrorState, PageHeader } from "../../components/ui/States";
import patientService from "../../services/patientService";
import queueService from "../../services/queueService";
import prescriptionService from "../../services/prescriptionService";
import feedbackService from "../../services/feedbackService";
import { APPOINTMENT_STATUS, QUEUE_STATUS } from "../../utils/constants";
import { formatDate, formatTime, minutesLabel, todayLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function PatientDashboard() {
  const [state, setState] = useState({ loading: true, error: null });
  const [appointments, setAppointments] = useState([]);
  const [queue, setQueue] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [reliability, setReliability] = useState(null);
  const [feedbackRows, setFeedbackRows] = useState([]);

  const load = async () => {
    setState({ loading: true, error: null });
    try {
      const profile = await patientService.myProfile();
      const [appts, queueData, rx, feedback] = await Promise.all([
        patientService.myAppointments(),
        queueService.my(),
        prescriptionService.listForPatient(profile.patient.id),
        feedbackService.myFeedback(),
      ]);
      setAppointments(appts || []);
      setQueue(queueData.queue || []);
      setPrescriptions(rx || []);
      setFeedbackRows(feedback || []);
      setReliability(profile.reliability || null);
      setState({ loading: false, error: null });
    } catch (error) {
      setState({ loading: false, error: errorMessage(error, "Could not load your dashboard.") });
    }
  };

  useEffect(() => { load(); }, []);

  if (state.loading) return <Spinner />;
  if (state.error) return <ErrorState message={state.error} onRetry={load} />;

  const today = todayLocal();
  const upcoming = appointments.filter((a) => a.appointmentDate >= today && a.status === "scheduled")
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate));
  const followUps = appointments.filter((a) => a.followUpOfId && a.status === "scheduled");
  const latestRx = prescriptions[0] || null;
  const liveEntry = queue.find((e) => ["waiting", "called", "in_consultation"].includes(e.status)) || null;

  return (
    <div>
      <PageHeader title="Welcome back" subtitle="Your appointments, queue position, and latest records at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Upcoming appointments" value={upcoming.length} icon={CalendarDays} tone="blue" />
        <StatCard label="Queue wait" value={liveEntry ? minutesLabel(liveEntry.waitingMinutes) : "Not queued"} icon={Clock} tone="amber" />
        <StatCard label="Prescriptions" value={prescriptions.length} icon={Pill} tone="purple" />
        <StatCard label="Feedback given" value={feedbackRows.length} icon={Star} tone="green" />
      </div>

      {reliability && (
        <Card className="mt-4" title="Appointment reliability" subtitle="Derived from your own booking history.">
          <div className="flex flex-wrap gap-6 text-sm text-gray-600">
            <span>Total visits: <strong>{reliability.total}</strong></span>
            <span>Completed: <strong>{reliability.completed}</strong></span>
            <span>Cancelled: <strong>{reliability.cancelled}</strong></span>
            <span>No-shows: <strong>{reliability.noShows}</strong></span>
          </div>
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Upcoming appointments" actions={<Link to="/patient/book" className="text-xs font-semibold text-gray-700 underline">Book new</Link>}>
          {upcoming.length === 0 && <EmptyState title="No upcoming appointments" hint="Browse doctors and book your next visit." />}
          <ul className="space-y-3">
            {upcoming.slice(0, 4).map((a) => (
              <li key={a.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">Dr. {a.doctor?.user?.name}</p>
                  <p className="text-xs text-gray-500">{a.doctor?.department?.name || "General"} · {formatDate(a.appointmentDate)} at {formatTime(a.appointmentTime)}</p>
                </div>
                <StatusBadge status={a.status} map={APPOINTMENT_STATUS} />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Live queue status" actions={<Link to="/patient/queue" className="text-xs font-semibold text-gray-700 underline">Open queue</Link>}>
          {!liveEntry && <EmptyState title="You are not in a queue today" hint="Check in from My Queue once you arrive." />}
          {liveEntry && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Your token</p>
              <p className="mt-1 text-4xl font-bold text-gray-900">#{liveEntry.tokenNumber}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                <StatusBadge status={liveEntry.status} map={QUEUE_STATUS} />
                <span>Dr. {liveEntry.doctor?.user?.name}</span>
                <span>Patients ahead: {liveEntry.patientsAhead}</span>
                <span>Est. wait: {minutesLabel(liveEntry.waitingMinutes)}</span>
              </div>
            </div>
          )}
        </Card>

        <Card title="Latest prescription" actions={latestRx ? <Link to="/patient/prescriptions" className="text-xs font-semibold text-gray-700 underline">View all</Link> : null}>
          {!latestRx && <EmptyState title="No prescriptions yet" />}
          {latestRx && (
            <div>
              <p className="text-sm font-semibold text-gray-800">Dr. {latestRx.doctor?.user?.name}</p>
              <p className="text-xs text-gray-500">{formatDate(latestRx.createdAt)} · {latestRx.medicines?.length || 0} medicine(s)</p>
              <ul className="mt-3 space-y-1 text-xs text-gray-600">
                {(latestRx.medicines || []).slice(0, 4).map((m) => (
                  <li key={m.id} className="rounded border border-gray-100 bg-gray-50 px-3 py-1.5">
                    {m.medicineName} · {m.dosage || "—"} · {m.frequency || "—"}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card title="Follow-up appointments">
          {followUps.length === 0 && <EmptyState title="No follow-ups scheduled" />}
          <ul className="space-y-3">
            {followUps.slice(0, 4).map((a) => (
              <li key={a.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">Dr. {a.doctor?.user?.name}</p>
                  <p className="text-xs text-gray-500">{formatDate(a.appointmentDate)} at {formatTime(a.appointmentTime)}</p>
                </div>
                <StatusBadge status={a.status} map={APPOINTMENT_STATUS} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
