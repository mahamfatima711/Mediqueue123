import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { PageHeader, Spinner } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import receptionService from "../../services/receptionService";
import patientService from "../../services/patientService";
import doctorService from "../../services/doctorService";
import departmentService from "../../services/departmentService";
import { errorMessage } from "../../utils/format";

export default function WalkInRegister() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [form, setForm] = useState({
    existingPatientId: "", newPatientName: "", newPatientEmail: "", newPatientPhone: "",
    departmentId: "", doctorId: "", reason: "",
  });

  useEffect(() => {
    (async () => {
      try {
        const [docs, depts, patientPage] = await Promise.all([
          doctorService.listDoctors(),
          departmentService.listDepartments(),
          patientService.listPatients({ limit: 100 }),
        ]);
        setDoctors(docs || []);
        setDepartments(depts || []);
        setPatients(patientPage.patients || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const usingExisting = !!form.existingPatientId;
    if (!usingExisting && form.newPatientName.trim().length < 2) {
      return toast.error("Provide an existing patient or a new patient name.");
    }
    if (!form.doctorId && !form.departmentId) {
      return toast.error("Select a doctor or a department with doctors on duty.");
    }
    setBusy(true);
    try {
      const data = await receptionService.registerWalkIn({
        existingPatientId: usingExisting ? Number(form.existingPatientId) : undefined,
        newPatient: usingExisting ? undefined : {
          name: form.newPatientName,
          email: form.newPatientEmail || undefined,
          phone: form.newPatientPhone || undefined,
        },
        doctorId: form.doctorId ? Number(form.doctorId) : undefined,
        departmentId: form.departmentId ? Number(form.departmentId) : undefined,
        reason: form.reason || undefined,
      });
      setReceipt(data);
      toast.success(`Walk-in registered — token #${data.token}`);
      setForm((prev) => ({ ...prev, existingPatientId: "", newPatientName: "", newPatientEmail: "", newPatientPhone: "", reason: "" }));
    } catch (err) {
      toast.error(errorMessage(err, "Walk-in registration failed."));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Walk-in registration" subtitle="Register an arriving patient, assign a doctor, and issue today's queue token." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Walk-in details">
          <form onSubmit={submit} className="space-y-4">
            <Select label="Existing patient" value={form.existingPatientId} onChange={set("existingPatientId")} placeholder="— New walk-in patient —"
              options={patients.map((p) => ({ value: String(p.id), label: `${p.user?.name || `#${p.id}`} · ${p.user?.email || ""}` }))} />

            {!form.existingPatientId && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Input label="Patient name *" value={form.newPatientName} onChange={set("newPatientName")} />
                <Input label="Email (optional)" type="email" value={form.newPatientEmail} onChange={set("newPatientEmail")} />
                <Input label="Phone (optional)" value={form.newPatientPhone} onChange={set("newPatientPhone")} />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Department" value={form.departmentId} onChange={set("departmentId")} placeholder="Any department"
                options={departments.map((d) => ({ value: String(d.id), label: d.name }))} />
              <Select label="Doctor" value={form.doctorId} onChange={set("doctorId")} placeholder="Auto-assign from department"
                options={doctors
                  .filter((d) => !form.departmentId || String(d.department?.id) === form.departmentId)
                  .map((d) => ({ value: String(d.id), label: `Dr. ${d.user?.name}` }))} />
            </div>

            <Textarea label="Reason for visit (optional)" value={form.reason} onChange={set("reason")} />

            <Button type="submit" loading={busy}>Register walk-in & issue token</Button>
          </form>
        </Card>

        <Card title="Token receipt" subtitle="Shown after a successful registration.">
          {!receipt && (
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-gray-600">No token issued yet</p>
              <p className="mt-1 text-xs text-gray-500">Register a walk-in to print the receipt.</p>
            </div>
          )}
          {receipt && (
            <div className="print-page rounded-xl border border-gray-300 p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">MediQueue walk-in token</p>
              <p className="mt-2 text-5xl font-black text-gray-900">#{receipt.token}</p>
              <dl className="mt-4 space-y-1 text-xs text-gray-600">
                <div className="flex justify-between"><dt>Patient</dt><dd className="font-semibold">{receipt.patient?.name}</dd></div>
                <div className="flex justify-between"><dt>Doctor</dt><dd className="font-semibold">Dr. {receipt.doctor?.name}</dd></div>
                <div className="flex justify-between"><dt>Department</dt><dd className="font-semibold">{receipt.doctor?.department || "—"}</dd></div>
                <div className="flex justify-between"><dt>Token status</dt><dd className="font-semibold">Waiting</dd></div>
              </dl>
              <div className="no-print mt-5">
                <Button size="sm" variant="secondary" onClick={() => window.print()}>Print receipt</Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
