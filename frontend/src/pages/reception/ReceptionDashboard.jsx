import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Users, Clock, AlertTriangle } from "lucide-react";
import Button from "../../components/ui/Button";
import Card, { StatCard } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { Modal } from "../../components/ui/Modal";
import { Input, Select } from "../../components/ui/Input";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import receptionService from "../../services/receptionService";
import queueService from "../../services/queueService";
import { APPOINTMENT_STATUS, QUEUE_STATUS, PRIORITY_LEVELS } from "../../utils/constants";
import { formatDate, minutesLabel } from "../../utils/date";
import { errorMessage } from "../../utils/format";
import useQueueLive from "../../hooks/useQueueLive";

export default function ReceptionDashboard() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [priorityFor, setPriorityFor] = useState(null);
  const [priorityForm, setPriorityForm] = useState({ level: "urgent", reason: "" });

  const refresh = useCallback(async () => {
    try {
      setData(await receptionService.dashboard());
    } catch (err) {
      setError(errorMessage(err, "Could not load the front-desk dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useQueueLive({ onEvent: refresh });

  const checkIn = async (appointment) => {
    setBusyId(appointment.id);
    try {
      const result = await receptionService.checkInAppointment(appointment.id);
      toast.success(`Checked in — token #${result.token}`);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err, "Check-in failed."));
    } finally {
      setBusyId(null);
    }
  };

  const submitPriority = async () => {
    if (!priorityForm.reason.trim()) return toast.error("A reason is mandatory for priority override.");
    setBusyId(priorityFor.id);
    try {
      await queueService.setPriority(priorityFor.id, priorityForm.level, priorityForm.reason);
      setPriorityFor(null);
      setPriorityForm({ level: "urgent", reason: "" });
      toast.success("Priority override applied and audited.");
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err, "Priority override failed."));
    } finally {
      setBusyId(null);
    }
  };

  const stageAction = async (entry, method, message) => {
    setBusyId(entry.id);
    try {
      await method();
      toast.success(message);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err, "Queue action failed."));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  const totals = data?.totals || {};
  const flagged = new Set((data?.flaggedPatientIds || []).map(Number));

  return (
    <div>
      <PageHeader title="Front desk" subtitle={`${formatDate(data?.date)} · arrivals, live queues, and priority handling.`}
        actions={<Link to="/reception/walk-in"><Button size="sm">Register walk-in</Button></Link>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's arrivals" value={totals.arrivals} icon={Users} tone="blue" />
        <StatCard label="Checked in" value={totals.checkedIn} icon={CheckCircle2} tone="purple" />
        <StatCard label="Waiting" value={totals.waiting} icon={Clock} tone="amber" />
        <StatCard label="No-shows" value={totals.noShows} icon={AlertTriangle} tone="red" />
      </div>

      <Card className="mt-4" title="Arrivals" subtitle="Check in booked patients to issue their queue token."
        actions={<span className="text-[11px] text-gray-400">Walk-ins today: {totals.walkIns}</span>}>
        {(!data?.arrivals || data.arrivals.length === 0) && <EmptyState title="No arrivals yet today" />}
        <ul className="space-y-2">
          {(data?.arrivals || []).map((arrival) => (
            <li key={arrival.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-2.5">
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  {arrival.patientName}
                  {flagged.has(Number(arrival.patientId)) && (
                    <span className="ml-2 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">
                      repeat no-show
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-500">
                  {arrival.time} · Dr. {arrival.doctorName} · {arrival.department || "General"} · {arrival.source === "walk_in" ? "Walk-in" : "Online"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={arrival.status} map={APPOINTMENT_STATUS} />
                {arrival.token && <StatusBadge status={arrival.stage} map={QUEUE_STATUS} />}
                {arrival.priority && arrival.priority !== "normal" && (
                  <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">{arrival.priority}</span>
                )}
                {!arrival.token && arrival.status === "scheduled" && (
                  <Button size="sm" loading={busyId === arrival.id} onClick={() => checkIn(arrival)}>Check in</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-4 space-y-4">
        {(data?.doctors || []).map((doctor) => (
          <Card key={doctor.id} title={`Dr. ${doctor.name}`} subtitle={`${doctor.department || "General"} · next token ${doctor.nextToken ?? "—"}`}
            actions={<span className="text-[11px] text-gray-400">{minutesLabel(doctor.consultationDurationMinutes)} per visit</span>}>
            {doctor.queue.length === 0 && <EmptyState title="No tokens yet for this doctor" />}
            <ul className="space-y-2">
              {doctor.queue.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">#{entry.tokenNumber} · {entry.patientName}</p>
                    <p className="text-xs text-gray-500">
                      Ahead {entry.patientsAhead} · est. wait {minutesLabel(entry.waitingMinutes)}
                      {entry.reason ? ` · ${entry.reason}` : ""}
                    </p>
                    {entry.priorityReason && <p className="text-xs font-semibold text-red-600">{entry.priorityLevel}: {entry.priorityReason}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={entry.status} map={QUEUE_STATUS} />
                    {entry.status === "waiting" && (
                      <Button size="sm" loading={busyId === entry.id}
                        onClick={() => stageAction(entry, () => queueService.callPatient(entry.id), "Patient called.")}>Call</Button>
                    )}
                    {entry.status === "called" && (
                      <Button size="sm" loading={busyId === entry.id}
                        onClick={() => stageAction(entry, () => queueService.startConsultation(entry.id), "Consultation started.")}>Start</Button>
                    )}
                    {entry.status === "in_consultation" && (
                      <Button size="sm" variant="success" loading={busyId === entry.id}
                        onClick={() => stageAction(entry, () => queueService.completePatient(entry.id), "Visit completed.")}>Complete</Button>
                    )}
                    {["waiting", "called"].includes(entry.status) && (
                      <>
                        <Button size="sm" variant="danger" loading={busyId === entry.id}
                          onClick={() => stageAction(entry, () => queueService.markNoShow(entry.id), "Marked no-show.")}>No-show</Button>
                        <Button size="sm" variant="secondary" onClick={() => setPriorityFor(entry)}>Priority</Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Modal open={!!priorityFor} title="Priority override" onClose={() => setPriorityFor(null)}>
        {priorityFor && (
          <div className="space-y-4">
            <p className="text-xs text-gray-500">
              Token #{priorityFor.tokenNumber} · {priorityFor.patientName}. Overrides are audited with the reason you provide.
            </p>
            <Select label="Priority level" value={priorityForm.level}
              onChange={(e) => setPriorityForm((p) => ({ ...p, level: e.target.value }))}
              options={Object.entries(PRIORITY_LEVELS).map(([value, cfg]) => ({ value, label: cfg.label }))} />
            <Input label="Reason (required)" value={priorityForm.reason}
              onChange={(e) => setPriorityForm((p) => ({ ...p, reason: e.target.value }))} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPriorityFor(null)}>Cancel</Button>
              <Button loading={busyId === priorityFor.id} onClick={submitPriority}>Apply override</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
