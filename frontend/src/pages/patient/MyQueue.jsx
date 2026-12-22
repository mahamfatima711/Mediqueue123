import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import queueService from "../../services/queueService";
import patientService from "../../services/patientService";
import appointmentService from "../../services/appointmentService";
import useQueueLive from "../../hooks/useQueueLive";
import { QUEUE_STATUS } from "../../utils/constants";
import { formatDate, formatTime, minutesLabel, todayLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function MyQueue() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [entries, setEntries] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const data = await queueService.my();
      setEntries(data.queue || []);
      setAppointments(await patientService.myAppointments());
    } catch (err) {
      setError(errorMessage(err, "Could not load your queue."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useQueueLive({ onEvent: refresh });

  const checkIn = async (appointment) => {
    setBusyId(appointment.id);
    try {
      await queueService.checkIn(appointment.id);
      toast.success(`Checked in — your token will appear in My Queue.`);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err, "Check-in failed."));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  const today = todayLocal();
  const todays = appointments.filter((a) => a.appointmentDate === today && a.status === "scheduled");
  const entryFor = (appointmentId) => entries.find((e) => e.appointment?.id === appointmentId);

  return (
    <div>
      <PageHeader title="My queue" subtitle="Live token, stage, and estimated waiting time for today's visits."
        actions={<Link to="/patient/appointments"><Button size="sm" variant="secondary">My appointments</Button></Link>} />

      <div className="space-y-4">
        {todays.length === 0 && entries.length === 0 && (
          <EmptyState title="No visits today" hint="Queue check-in becomes available on the day of your appointment." />
        )}

        {todays.map((appointment) => {
          const entry = entryFor(appointment.id);
          if (entry) return null;
          return (
            <Card key={appointment.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-gray-900">Dr. {appointment.doctor?.user?.name}</p>
                  <p className="text-xs text-gray-500">{formatTime(appointment.appointmentTime)} · {appointment.reason || "Consultation"}</p>
                </div>
                <Button size="sm" loading={busyId === appointment.id} onClick={() => checkIn(appointment)}>
                  Check in for token
                </Button>
              </div>
            </Card>
          );
        })}

        {entries.map((entry) => (
          <Card key={entry.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Token</p>
                <p className="text-4xl font-bold text-gray-900">#{entry.tokenNumber}</p>
                <p className="mt-1 text-sm text-gray-700">Dr. {entry.doctor?.user?.name} · {entry.doctor?.department?.name || "General"}</p>
                <p className="text-xs text-gray-500">{formatDate(entry.queue?.queueDate || today)} · appointment at {formatTime(entry.appointment?.appointmentTime)}</p>
              </div>
              <div className="space-y-2 text-right">
                <StatusBadge status={entry.status} map={QUEUE_STATUS} />
                <p className="text-xs text-gray-500">Patients ahead: <strong>{entry.patientsAhead}</strong></p>
                <p className="text-xs text-gray-500">Est. wait: <strong>{minutesLabel(entry.waitingMinutes)}</strong></p>
                {entry.priorityLevel !== "normal" && (
                  <p className="text-xs font-semibold text-red-600">Priority: {entry.priorityLevel} — {entry.priorityReason}</p>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
