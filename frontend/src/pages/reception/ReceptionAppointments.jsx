import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Table, SearchBar, Pagination } from "../../components/ui/Table";
import { StatusBadge } from "../../components/ui/Badge";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import receptionService from "../../services/receptionService";
import appointmentService from "../../services/appointmentService";
import doctorService from "../../services/doctorService";
import patientService from "../../services/patientService";
import { APPOINTMENT_STATUS } from "../../utils/constants";
import { formatDate, formatTime, todayLocal, addDaysLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function ReceptionAppointments() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rescheduling, setRescheduling] = useState(null);
  const [slots, setSlots] = useState([]);
  const [resForm, setResForm] = useState({ appointmentDate: "", appointmentTime: "", cancelReason: "" });
  const limit = 10;

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const data = await appointmentService.listAppointments({
        page, limit, search: search || undefined, status: status || undefined,
      });
      setRows(data.appointments || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(errorMessage(err, "Could not load appointments."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, status]);

  useEffect(() => {
    (async () => {
      try {
        setDoctors(await doctorService.listDoctors());
        setPatients((await patientService.listPatients({ limit: 100 })).patients || []);
      } catch { /* optional helpers */ }
    })();
  }, []);

  const [createForm, setCreateForm] = useState({
    patientId: "", doctorId: "", appointmentDate: "", appointmentTime: "", reason: "",
  });
  const [createSlots, setCreateSlots] = useState([]);

  useEffect(() => {
    if (!createForm.doctorId || !createForm.appointmentDate) { setCreateSlots([]); return; }
    doctorService.availableSlots(createForm.doctorId, createForm.appointmentDate)
      .then(setCreateSlots)
      .catch(() => setCreateSlots([]));
  }, [createForm.doctorId, createForm.appointmentDate]);

  const bookForPatient = async (event) => {
    event.preventDefault();
    setBusy(true);
    // Reception books through the patient's own account scope: create the
    // appointment on the patient's behalf via the staff booking bridge below.
    try {
      await receptionService.bookForPatient({
        patientId: Number(createForm.patientId),
        doctorId: Number(createForm.doctorId),
        appointmentDate: createForm.appointmentDate,
        appointmentTime: createForm.appointmentTime,
        reason: createForm.reason || "Booked at front desk",
      });
      setCreating(false);
      setCreateForm({ patientId: "", doctorId: "", appointmentDate: "", appointmentTime: "", reason: "" });
      toast.success("Appointment booked for the patient.");
      await load();
    } catch (err) {
      toast.error(err.message || "Booking failed.");
    } finally {
      setBusy(false);
    }
  };

  const openReschedule = async (appointment) => {
    setRescheduling(appointment);
    setResForm({ appointmentDate: "", appointmentTime: "", cancelReason: "" });
    setSlots([]);
  };

  useEffect(() => {
    if (!rescheduling || !resForm.appointmentDate) return;
    doctorService.availableSlots(rescheduling.doctor?.id, resForm.appointmentDate, rescheduling.id)
      .then(setSlots)
      .catch(() => setSlots([]));
  }, [rescheduling, resForm.appointmentDate]);

  const submitReschedule = async () => {
    setBusy(true);
    try {
      await appointmentService.reschedule(rescheduling.id, {
        appointmentDate: resForm.appointmentDate, appointmentTime: resForm.appointmentTime,
      });
      setRescheduling(null);
      toast.success("Appointment rescheduled.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Reschedule failed."));
    } finally {
      setBusy(false);
    }
  };

  const cancelAppointment = async (appointment) => {
    try {
      await appointmentService.cancel(appointment.id, "Cancelled at front desk");
      toast.success("Appointment cancelled.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Cancellation failed."));
    }
  };

  if (loading && rows.length === 0 && !error) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Appointments" subtitle="Book on behalf of patients, reschedule, or cancel with recorded reasons."
        actions={<Button size="sm" onClick={() => setCreating(true)}>Book for patient</Button>} />

      <Card padded={false} actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-52"><SearchBar value={search} onChange={setSearch} placeholder="Search patient…" /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">All statuses</option>
            {Object.entries(APPOINTMENT_STATUS).map(([key, cfg]) => (
              <option key={key} value={key}>{cfg.label}</option>
            ))}
          </select>
        </div>
      }>
        <Table
          loading={loading}
          rows={rows}
          emptyMessage="No appointments match."
          columns={[
            { key: "patient", label: "Patient", render: (row) => (
              <div>
                <p className="font-semibold text-gray-800">{row.patient?.user?.name}</p>
                <p className="text-xs text-gray-500">{row.patient?.user?.phone || "—"}</p>
              </div>
            ) },
            { key: "doctor", label: "Doctor", render: (row) => `Dr. ${row.doctor?.user?.name}` },
            { key: "date", label: "When", render: (row) => `${formatDate(row.appointmentDate)} · ${formatTime(row.appointmentTime)}` },
            { key: "source", label: "Source", render: (row) => row.source === "walk_in" ? "Walk-in" : "Online" },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} map={APPOINTMENT_STATUS} /> },
            { key: "actions", label: "", align: "right", render: (row) => (
              <div className="flex justify-end gap-2">
                {row.status === "scheduled" && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => openReschedule(row)}>Reschedule</Button>
                    <Button size="sm" variant="danger" onClick={() => cancelAppointment(row)}>Cancel</Button>
                  </>
                )}
              </div>
            ) },
          ]}
          footer={<Pagination page={page} limit={limit} total={total} onPage={setPage} />}
        />
      </Card>

      <Modal open={creating} title="Book appointment for a patient" onClose={() => setCreating(false)}>
        <form onSubmit={bookForPatient} className="space-y-4">
          <Select label="Patient" value={createForm.patientId}
            onChange={(e) => setCreateForm((p) => ({ ...p, patientId: e.target.value }))} placeholder="Select patient"
            options={patients.map((p) => ({ value: String(p.id), label: `${p.user?.name} · ${p.user?.email || ""}` }))} />
          <Select label="Doctor" value={createForm.doctorId}
            onChange={(e) => setCreateForm((p) => ({ ...p, doctorId: e.target.value, appointmentTime: "" }))} placeholder="Select doctor"
            options={doctors.map((d) => ({ value: String(d.id), label: `Dr. ${d.user?.name}` }))} />
          <Input label="Date" type="date" min={todayLocal()} max={addDaysLocal(60)}
            value={createForm.appointmentDate}
            onChange={(e) => setCreateForm((p) => ({ ...p, appointmentDate: e.target.value, appointmentTime: "" }))} />
          <div className="flex flex-wrap gap-2">
            {createSlots.map((slot) => (
              <button key={slot} type="button" onClick={() => setCreateForm((p) => ({ ...p, appointmentTime: slot }))}
                className={`rounded-lg border px-3 py-1 text-xs font-semibold ${createForm.appointmentTime === slot ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 text-gray-600"}`}>{slot}</button>
            ))}
          </div>
          <Textarea label="Reason" value={createForm.reason} onChange={(e) => setCreateForm((p) => ({ ...p, reason: e.target.value }))} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setCreating(false)}>Cancel</Button>
            <Button type="submit" loading={busy} disabled={!createForm.patientId || !createForm.appointmentDate || !createForm.appointmentTime}>
              Book appointment
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!rescheduling} title="Reschedule appointment" onClose={() => setRescheduling(null)}>
        {rescheduling && (
          <div className="space-y-4">
            <Input label="New date" type="date" min={todayLocal()} max={addDaysLocal(60)}
              value={resForm.appointmentDate}
              onChange={(e) => setResForm((p) => ({ ...p, appointmentDate: e.target.value, appointmentTime: "" }))} />
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => (
                <button key={slot} onClick={() => setResForm((p) => ({ ...p, appointmentTime: slot }))}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${resForm.appointmentTime === slot ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 text-gray-600"}`}>{slot}</button>
              ))}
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
    </div>
  );
}
