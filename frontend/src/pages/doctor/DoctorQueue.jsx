import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card, { StatCard } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import doctorService from "../../services/doctorService";
import queueService from "../../services/queueService";
import { QUEUE_STATUS } from "../../utils/constants";
import { formatTime, minutesLabel } from "../../utils/date";
import { errorMessage } from "../../utils/format";
import useQueueLive from "../../hooks/useQueueLive";

export default function DoctorQueue() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctorId, setDoctorId] = useState(null);
  const [board, setBoard] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const refresh = useCallback(async (id) => {
    const target = id || doctorId;
    if (!target) return;
    try {
      setBoard(await queueService.forDoctor(target));
    } catch (err) {
      setError(errorMessage(err, "Could not load the queue."));
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    (async () => {
      try {
        const profile = await doctorService.myProfile();
        setDoctorId(profile.doctor.id);
        await refresh(profile.doctor.id);
      } catch (err) {
        setError(errorMessage(err, "Doctor profile missing."));
        setLoading(false);
      }
    })();
  }, []);

  useQueueLive({ room: doctorId ? `doctor:${doctorId}` : null, onEvent: () => refresh() });

  const act = async (entry, action, successMessage) => {
    setBusyId(entry.id);
    try {
      await action();
      toast.success(successMessage);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err, "Queue action failed."));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={() => refresh()} />;

  const stats = board?.stats || {};
  const entries = board?.queue || [];

  return (
    <div>
      <PageHeader title="Patient queue" subtitle="Waiting → Called → In consultation → Completed / No-show. Completion requires a saved consultation record." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total tokens" value={stats.total} tone="gray" />
        <StatCard label="Waiting" value={stats.waiting} tone="amber" />
        <StatCard label="Called" value={stats.called} tone="blue" />
        <StatCard label="In consultation" value={stats.inConsultation} tone="purple" />
        <StatCard label="Completed" value={stats.completed} tone="green" />
      </div>

      <Card className="mt-4" title="Queue board" subtitle="Ordered by priority rank, then token number."
        actions={<span className="text-[11px] text-gray-400">Next token: {board?.nextToken ?? "—"}</span>}>
        {entries.length === 0 && <EmptyState title="No patients checked in yet" />}
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-xl border border-gray-200 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-gray-900">
                    #{entry.tokenNumber} · {entry.appointment?.patient?.user?.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    Appointment {formatTime(entry.appointment?.appointmentTime)} · {entry.appointment?.reason || "Consultation"}
                    {entry.appointment?.followUpOfId ? " · follow-up" : ""}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Ahead: {entry.patientsAhead} · Est. wait {minutesLabel(entry.waitingMinutes)}
                  </p>
                  {entry.priorityLevel !== "normal" && (
                    <p className="mt-1 text-xs font-semibold text-red-600">Priority: {entry.priorityLevel} — {entry.priorityReason}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={entry.status} map={QUEUE_STATUS} />
                  <div className="flex flex-wrap justify-end gap-2">
                    {entry.status === "waiting" && (
                      <Button size="sm" loading={busyId === entry.id}
                        onClick={() => act(entry, () => queueService.callPatient(entry.id), "Patient called.")}>Call</Button>
                    )}
                    {entry.status === "called" && (
                      <>
                        <Button size="sm" loading={busyId === entry.id}
                          onClick={() => act(entry, () => queueService.startConsultation(entry.id), "Consultation started.")}>Start</Button>
                        <Link to={`/doctor/consultations/${entry.appointment?.id}`}>
                          <Button size="sm" variant="secondary">Open workspace</Button>
                        </Link>
                      </>
                    )}
                    {entry.status === "in_consultation" && (
                      <>
                        <Link to={`/doctor/consultations/${entry.appointment?.id}`}>
                          <Button size="sm" variant="secondary">Open workspace</Button>
                        </Link>
                        <Button size="sm" variant="success" loading={busyId === entry.id}
                          onClick={() => act(entry, () => queueService.completePatient(entry.id), "Visit completed.")}>Complete</Button>
                      </>
                    )}
                    {["waiting", "called"].includes(entry.status) && (
                      <Button size="sm" variant="danger" loading={busyId === entry.id}
                        onClick={() => act(entry, () => queueService.markNoShow(entry.id), "Marked as no-show.")}>No-show</Button>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
