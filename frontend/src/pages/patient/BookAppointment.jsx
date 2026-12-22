import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { Input, Textarea } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState, EmptyState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import doctorService from "../../services/doctorService";
import departmentService from "../../services/departmentService";
import appointmentService from "../../services/appointmentService";
import { todayLocal, addDaysLocal, formatDate } from "../../utils/date";
import { money, errorMessage } from "../../utils/format";

const steps = ["Choose doctor", "Date & time", "Confirm"];

export default function BookAppointment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ appointmentDate: "", appointmentTime: "", reason: "" });
  const [step, setStep] = useState(params.get("doctorId") ? 2 : 1);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [docs, depts] = await Promise.all([
          doctorService.listDoctors(),
          departmentService.listDepartments(),
        ]);
        setDoctors(docs || []);
        setDepartments(depts || []);
        const preId = params.get("doctorId");
        if (preId) {
          const doctor = await doctorService.getDoctor(preId);
          setSelected(doctor);
        }
      } catch (err) {
        setError(errorMessage(err, "Could not load booking data."));
      } finally {
        setLoading(false);
      }
    })();
  }, [params]);

  useEffect(() => {
    if (step !== 2 || !selected || !form.appointmentDate) { setSlots([]); return; }
    doctorService.availableSlots(selected.id, form.appointmentDate)
      .then(setSlots)
      .catch(() => setSlots([]));
  }, [step, selected, form.appointmentDate]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} />;

  if (done) {
    return (
      <div>
        <PageHeader title="Appointment booked" subtitle="A confirmation is saved in your history and notifications." />
        <Card>
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <CalendarCheck size={40} className="text-green-600" />
            <p className="text-lg font-bold text-gray-900">Dr. {done.doctor?.user?.name}</p>
            <p className="text-sm text-gray-600">{formatDate(done.appointmentDate)} at {String(done.appointmentTime).slice(0, 5)}</p>
          </div>
          <div className="flex justify-center gap-2">
            <Button onClick={() => navigate("/patient/appointments")}>View my appointments</Button>
            <Button variant="secondary" onClick={() => { setDone(null); setSelected(null); setStep(1); setForm({ appointmentDate: "", appointmentTime: "", reason: "" }); }}>
              Book another
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const filtered = doctors.filter((d) => {
    if (departmentId && String(d.department?.id) !== departmentId) return false;
    const needle = search.toLowerCase();
    return (d.user?.name || "").toLowerCase().includes(needle) || (d.department?.name || "").toLowerCase().includes(needle);
  });

  const submit = async () => {
    setBusy(true);
    try {
      const data = await appointmentService.book({
        doctorId: selected.id,
        appointmentDate: form.appointmentDate,
        appointmentTime: form.appointmentTime,
        reason: form.reason || undefined,
      });
      setDone(data.appointment);
      toast.success("Appointment booked.");
    } catch (err) {
      toast.error(errorMessage(err, "Booking failed."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Book an appointment" subtitle="Availability is validated live against the doctor's schedule." />

      <Card className="mb-4">
        <div className="flex items-center gap-2">
          {steps.map((label, index) => (
            <div key={label} className="flex flex-1 items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                step === index + 1 ? "bg-gray-900 text-white" : step > index + 1 ? "bg-green-600 text-white" : "bg-gray-200 text-gray-500"
              }`}>{index + 1}</span>
              <span className={`text-xs font-semibold ${step === index + 1 ? "text-gray-900" : "text-gray-500"}`}>{label}</span>
              {index < steps.length - 1 && <span className="h-px flex-1 bg-gray-200" />}
            </div>
          ))}
        </div>
      </Card>

      {step === 1 && (
        <div>
          <div className="mb-4 flex flex-wrap gap-3">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search doctor or department…"
              className="min-w-[220px] flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-500 focus:outline-none" />
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-500 focus:outline-none">
              <option value="">All departments</option>
              {departments.map((d) => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
            </select>
          </div>

          {filtered.length === 0 && <EmptyState title="No doctors found" />}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((doctor) => (
              <button key={doctor.id} onClick={() => { setSelected(doctor); setStep(2); }}
                className="rounded-xl border border-gray-200 bg-white p-5 text-left shadow-card hover:border-gray-400">
                <p className="text-sm font-bold text-gray-900">Dr. {doctor.user?.name}</p>
                <p className="text-xs text-gray-500">{doctor.department?.name || "General Medicine"}</p>
                <p className="mt-2 text-xs text-gray-600">{money(doctor.consultationFee)} · {doctor.consultationDurationMinutes || 30} min · {doctor.experienceYears || 0} yrs</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && selected && (
        <Card title={`Dr. ${selected.user?.name}`} subtitle={`${selected.department?.name || "General"} · live availability for the selected date`}
          actions={<Button size="sm" variant="ghost" onClick={() => { setStep(1); setSelected(null); }}>Change doctor</Button>}>
          <Input label="Appointment date" type="date" min={todayLocal()} max={addDaysLocal(60)}
            value={form.appointmentDate}
            onChange={(e) => setForm((p) => ({ ...p, appointmentDate: e.target.value, appointmentTime: "" }))} />

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-gray-600">Available slots</p>
            {form.appointmentDate && slots.length === 0 && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                No free slots for this date — the doctor may be on leave, blocked, or fully booked.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => (
                <button key={slot} onClick={() => setForm((p) => ({ ...p, appointmentTime: slot }))}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    form.appointmentTime === slot ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-600 hover:border-gray-500"
                  }`}>{slot}</button>
              ))}
            </div>
          </div>

          <Textarea className="mt-4" label="Reason for visit (optional)" value={form.reason}
            onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} />

          <div className="mt-5 flex gap-2">
            <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
            <Button disabled={!form.appointmentDate || !form.appointmentTime} onClick={() => setStep(3)}>Continue</Button>
          </div>
        </Card>
      )}

      {step === 3 && selected && (
        <Card title="Confirm your appointment">
          <dl className="space-y-2 text-sm">
            {[["Doctor", `Dr. ${selected.user?.name}`],
              ["Department", selected.department?.name || "General Medicine"],
              ["Date", formatDate(form.appointmentDate)],
              ["Time", form.appointmentTime],
              ["Fee", money(selected.consultationFee)],
              ...(form.reason ? [["Reason", form.reason]] : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between border-b border-gray-100 py-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
                <dd className="font-semibold text-gray-800">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex gap-2">
            <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
            <Button className="flex-1" loading={busy} onClick={submit}>Confirm appointment</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
