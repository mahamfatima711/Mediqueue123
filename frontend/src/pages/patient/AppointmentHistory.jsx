import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { Input, Textarea } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { StarRating } from "../../components/ui/States";
import { PageHeader, Spinner, ErrorState, EmptyState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import patientService from "../../services/patientService";
import appointmentService from "../../services/appointmentService";
import doctorService from "../../services/doctorService";
import { APPOINTMENT_STATUS } from "../../utils/constants";
import { formatDate, formatTime, todayLocal, addDaysLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function AppointmentHistory() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState("all");

  const [rescheduling, setRescheduling] = useState(null);
  const [slots, setSlots] = useState([]);
  const [resForm, setResForm] = useState({ appointmentDate: "", appointmentTime: "" });
  const [busy, setBusy] = useState(false);

  const [cancelling, setCancelling] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  const [rating, setRating] = useState(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [comment, setComment] = useState("");

  const load = async () => {
    setLoading(true); setError(null);
    try {
      setAppointments(await patientService.myAppointments());
    } catch (err) {
      setError(errorMessage(err, "Could not load your appointments."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openReschedule = async (appointment) => {
    setRescheduling(appointment);
    setResForm({ appointmentDate: "", appointmentTime: "" });
    setSlots([]);
  };

  useEffect(() => {
    if (!rescheduling || !resForm.appointmentDate) return;
    doctorService.availableSlots(rescheduling.doctor.id, resForm.appointmentDate, rescheduling.id)
      .then(setSlots)
      .catch(() => setSlots([]));
  }, [rescheduling, resForm.appointmentDate]);

  const submitReschedule = async () => {
    setBusy(true);
    try {
      const data = await appointmentService.reschedule(rescheduling.id, resForm);
      setAppointments((prev) => prev.map((a) => (a.id === data.appointment.id ? data.appointment : a)));
      setRescheduling(null);
      toast.success("Appointment rescheduled.");
    } catch (err) {
      toast.error(errorMessage(err, "Reschedule failed."));
    } finally {
      setBusy(false);
    }
  };

  const submitCancel = async () => {
    setBusy(true);
    try {
      const data = await appointmentService.cancel(cancelling.id, cancelReason);
      setAppointments((prev) => prev.map((a) => (a.id === data.appointment.id ? data.appointment : a)));
      setCancelling(null); setCancelReason("");
      toast.success("Appointment cancelled.");
    } catch (err) {
      toast.error(errorMessage(err, "Cancellation failed."));
    } finally {
      setBusy(false);
    }
  };

  const openFeedback = async (appointment) => {
    setRating(appointment);
    setRatingValue(5); setComment("");
    try {
      const existing = await appointmentService.getFeedback(appointment.id);
      if (existing) { setRatingValue(existing.rating); setComment(existing.comment || ""); }
    } catch { /* none yet */ }
  };

  const submitFeedback = async () => {
    setBusy(true);
    try {
      await appointmentService.submitFeedback(rating.id, { rating: ratingValue, comment });
      setRating(null);
      toast.success("Feedback recorded.");
    } catch (err) {
      toast.error(errorMessage(err, "Feedback failed."));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const today = todayLocal();
  const visible = appointments.filter((a) =>
    filter === "all" ? true :
    filter === "upcoming" ? a.appointmentDate >= today && a.status === "scheduled" :
    filter === "past" ? a.appointmentDate < today || ["completed", "cancelled", "no_show"].includes(a.status) : true
  );

  return (
    <div>
      <PageHeader title="My appointments" subtitle="Reschedule or cancel upcoming visits; review history and leave feedback."
        actions={<Link to="/patient/book"><Button size="sm">Book new</Button></Link>} />

      <div className="mb-4 flex gap-2">
        {["all", "upcoming", "past"].map((key) => (
          <button key={key} onClick={() => setFilter(key)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === key ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-600"}`}>
            {key === "all" ? "All" : key === "upcoming" ? "Upcoming" : "Past"}
          </button>
        ))}
      </div>

      {visible.length === 0 && <EmptyState title="No appointments in this view" />}

      <div className="space-y-3">
        {visible.map((appointment) => (
          <Card key={appointment.id} padded={false}>
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <p className="text-sm font-bold text-gray-900">Dr. {appointment.doctor?.user?.name}</p>
                <p className="text-xs text-gray-500">
                  {appointment.doctor?.department?.name || "General"} · {formatDate(appointment.appointmentDate)} at {formatTime(appointment.appointmentTime)}
                </p>
                {appointment.reason && <p className="mt-1 text-xs text-gray-500">Reason: {appointment.reason}</p>}
                {appointment.followUpOfId && <p className="mt-1 text-[11px] text-gray-400">Follow-up of appointment #{appointment.followUpOfId}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={appointment.status} map={APPOINTMENT_STATUS} />
                {appointment.status === "scheduled" && appointment.appointmentDate >= today && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => openReschedule(appointment)}>Reschedule</Button>
                    <Button size="sm" variant="danger" onClick={() => setCancelling(appointment)}>Cancel</Button>
                  </>
                )}
                {appointment.status === "completed" && (
                  <Button size="sm" variant="secondary" onClick={() => openFeedback(appointment)}>Rate visit</Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!rescheduling} title="Reschedule appointment" onClose={() => setRescheduling(null)}>
        {rescheduling && (
          <div className="space-y-4">
            <Input label="New date" type="date" min={todayLocal()} max={addDaysLocal(60)}
              value={resForm.appointmentDate}
              onChange={(e) => setResForm((p) => ({ ...p, appointmentDate: e.target.value, appointmentTime: "" }))} />
            <div>
              <p className="mb-2 text-xs font-semibold text-gray-600">Available slots</p>
              <div className="flex flex-wrap gap-2">
                {slots.map((slot) => (
                  <button key={slot} onClick={() => setResForm((p) => ({ ...p, appointmentTime: slot }))}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${resForm.appointmentTime === slot ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 text-gray-600"}`}>{slot}</button>
                ))}
                {resForm.appointmentDate && slots.length === 0 && <p className="text-xs text-gray-400">No free slots for this date.</p>}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setRescheduling(null)}>Close</Button>
              <Button loading={busy} disabled={!resForm.appointmentDate || !resForm.appointmentTime} onClick={submitReschedule}>
                Confirm reschedule
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!cancelling} title="Cancel appointment" onClose={() => setCancelling(null)}>
        <Textarea label="Cancellation reason (optional)" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setCancelling(null)}>Keep appointment</Button>
          <Button variant="danger" loading={busy} onClick={submitCancel}>Cancel appointment</Button>
        </div>
      </Modal>

      <Modal open={!!rating} title="Rate your visit" onClose={() => setRating(null)}>
        <div className="space-y-4">
          <StarRating value={ratingValue} onChange={setRatingValue} />
          <Textarea label="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRating(null)}>Close</Button>
            <Button loading={busy} disabled={!ratingValue} onClick={submitFeedback}>Submit feedback</Button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
