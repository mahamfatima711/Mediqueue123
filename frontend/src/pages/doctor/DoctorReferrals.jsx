import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { Select, Input, Textarea } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import doctorService from "../../services/doctorService";
import referralService from "../../services/referralService";
import departmentService from "../../services/departmentService";
import { REFERRAL_STATUS } from "../../utils/constants";
import { errorMessage } from "../../utils/format";

export default function DoctorReferrals() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState({ outgoing: [], incoming: [] });
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ patientId: "", toDoctorId: "", toDepartmentId: "", reason: "", urgency: "routine" });

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [data, docs, depts] = await Promise.all([
        referralService.listReferrals(),
        doctorService.listDoctors(),
        departmentService.listDepartments(),
      ]);
      setRows({ outgoing: data.outgoing || [], incoming: data.incoming || [] });
      setDoctors(docs || []);
      setDepartments(depts || []);
      try {
        // Doctor-scoped directory: patients this doctor has actually treated.
        const directory = await doctorService.referralPatients();
        setPatients((directory || []).map((p) => ({ id: p.id, user: { name: p.name } })));
      } catch {
        setPatients([]);
      }
    } catch (err) {
      setError(errorMessage(err, "Could not load referrals."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.patientId || (!form.toDoctorId && !form.toDepartmentId)) {
      return toast.error("Choose a patient and a destination doctor or department.");
    }
    setBusy(true);
    try {
      await referralService.createReferral({
        patientId: Number(form.patientId),
        toDoctorId: form.toDoctorId ? Number(form.toDoctorId) : undefined,
        toDepartmentId: form.toDepartmentId ? Number(form.toDepartmentId) : undefined,
        reason: form.reason || undefined,
        urgency: form.urgency,
      });
      setOpen(false);
      setForm({ patientId: "", toDoctorId: "", toDepartmentId: "", reason: "", urgency: "routine" });
      toast.success("Referral created.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Referral creation failed."));
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (referral, status) => {
    try {
      await referralService.updateStatus(referral.id, status);
      toast.success(`Referral marked ${status}.`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Status update failed."));
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const rowCard = (referral, direction) => (
    <li key={referral.id} className="rounded-xl border border-gray-200 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">{referral.patient?.user?.name}</p>
          <p className="text-xs text-gray-500">
            {direction === "out" ? `To Dr. ${referral.toDoctor?.user?.name || "—"}` : `From Dr. ${referral.fromDoctor?.user?.name}`}
            {referral.toDepartment ? ` · ${referral.toDepartment.name}` : ""} · {referral.urgency}
          </p>
          <p className="mt-1 text-xs text-gray-500">{referral.reason}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={referral.status} map={REFERRAL_STATUS} />
          {referral.status === "open" && direction === "in" && (
            <Button size="sm" onClick={() => setStatus(referral, "accepted")}>Accept</Button>
          )}
          {["open", "accepted"].includes(referral.status) && (
            <Button size="sm" variant="secondary" onClick={() => setStatus(referral, "completed")}>Complete</Button>
          )}
          {referral.status === "open" && (
            <Button size="sm" variant="ghost" onClick={() => setStatus(referral, "declined")}>Decline</Button>
          )}
        </div>
      </div>
    </li>
  );

  return (
    <div>
      <PageHeader title="Referrals" subtitle="Incoming and outgoing hand-offs with status tracking."
        actions={<Button size="sm" onClick={() => setOpen(true)}>New referral</Button>} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Outgoing referrals">
          {rows.outgoing.length === 0 ? <EmptyState title="No outgoing referrals" /> : <ul className="space-y-3">{rows.outgoing.map((r) => rowCard(r, "out"))}</ul>}
        </Card>
        <Card title="Incoming referrals">
          {rows.incoming.length === 0 ? <EmptyState title="No incoming referrals" /> : <ul className="space-y-3">{rows.incoming.map((r) => rowCard(r, "in"))}</ul>}
        </Card>
      </div>

      <Modal open={open} title="Create referral" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <Select label="Patient" value={form.patientId}
            onChange={(e) => setForm((p) => ({ ...p, patientId: e.target.value }))} placeholder="Select patient"
            options={patients.map((p) => ({ value: String(p.id), label: p.user?.name || `#${p.id}` }))} />
          <Select label="Refer to doctor (optional)" value={form.toDoctorId}
            onChange={(e) => setForm((p) => ({ ...p, toDoctorId: e.target.value }))} placeholder="Select doctor"
            options={doctors.map((d) => ({ value: String(d.id), label: `Dr. ${d.user?.name}` }))} />
          <Select label="Refer to department (optional)" value={form.toDepartmentId}
            onChange={(e) => setForm((p) => ({ ...p, toDepartmentId: e.target.value }))} placeholder="Select department"
            options={departments.map((d) => ({ value: String(d.id), label: d.name }))} />
          <Select label="Urgency" value={form.urgency}
            onChange={(e) => setForm((p) => ({ ...p, urgency: e.target.value }))}
            options={[{ value: "routine", label: "Routine" }, { value: "urgent", label: "Urgent" }]} />
          <Textarea label="Reason" value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Create referral</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
