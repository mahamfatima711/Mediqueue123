import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Table } from "../../components/ui/Table";
import { Modal } from "../../components/ui/Modal";
import { Input, Textarea, Select } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import departmentService from "../../services/departmentService";
import doctorService from "../../services/doctorService";
import { percent, errorMessage } from "../../utils/format";

export default function AdminDepartments() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [clinicsFor, setClinicsFor] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", headDoctorId: "" });
  const [clinicForm, setClinicForm] = useState({ roomIdentifier: "", location: "" });

  const load = async () => {
    setLoading(true); setError(null);
    try {
      setRows(await departmentService.listDepartments());
      setDoctors(await doctorService.listDoctors());
    } catch (err) {
      setError(errorMessage(err, "Could not load departments."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openClinics = async (department) => {
    setClinicsFor(department);
    try { setClinics(await departmentService.listClinics(department.id)); } catch { setClinics([]); }
  };

  const submitDepartment = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = {
        name: form.name, description: form.description || undefined,
        headDoctorId: form.headDoctorId ? Number(form.headDoctorId) : form.headDoctorId === "" ? undefined : form.headDoctorId,
      };
      if (editing) {
        await departmentService.updateDepartment(editing.id, {
          ...payload,
          headDoctorId: form.headDoctorId === "" ? null : payload.headDoctorId,
        });
      } else {
        await departmentService.createDepartment(payload);
      }
      setEditing(null); setCreating(false);
      setForm({ name: "", description: "", headDoctorId: "" });
      toast.success("Department saved.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Department save failed."));
    } finally {
      setBusy(false);
    }
  };

  const removeDepartment = async (department) => {
    try {
      await departmentService.deleteDepartment(department.id);
      toast.success("Department deleted; linked doctors kept, unassigned.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Delete failed."));
    }
  };

  const addClinic = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await departmentService.createClinic(clinicsFor.id, clinicForm);
      setClinicForm({ roomIdentifier: "", location: "" });
      setClinics(await departmentService.listClinics(clinicsFor.id));
      toast.success("Clinic room added.");
    } catch (err) {
      toast.error(errorMessage(err, "Clinic add failed."));
    } finally {
      setBusy(false);
    }
  };

  const removeClinic = async (clinic) => {
    try {
      await departmentService.deleteClinic(clinicsFor.id, clinic.id);
      setClinics(await departmentService.listClinics(clinicsFor.id));
      toast.success("Clinic removed.");
    } catch (err) {
      toast.error(errorMessage(err, "Clinic removal failed."));
    }
  };

  const openStats = async (department) => {
    try {
      const stats = await departmentService.departmentStats(department.id);
      toast.info(`${department.name}: ${stats.appointments.total} appointments, ${stats.appointments.completed} completed, utilization ${percent(stats.appointments.total ? stats.appointments.completed / stats.appointments.total * 100 : 0)}.`);
    } catch (err) {
      toast.error(errorMessage(err, "Stats unavailable."));
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Departments & clinics" subtitle="Create departments, assign doctors as heads, and manage clinic rooms."
        actions={<Button size="sm" onClick={() => { setCreating(true); setEditing(null); setForm({ name: "", description: "", headDoctorId: "" }); }}>New department</Button>} />

      <Card padded={false}>
        <Table
          rows={rows}
          columns={[
            { key: "name", label: "Department", render: (row) => (
              <div>
                <p className="font-semibold text-gray-800">{row.name}</p>
                {row.description && <p className="text-xs text-gray-500">{row.description}</p>}
              </div>
            ) },
            { key: "doctors", label: "Doctors", render: (row) => row.doctorCount ?? 0 },
            { key: "actions", label: "", align: "right", render: (row) => (
              <div className="flex flex-wrap justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={() => openClinics(row)}>Clinics</Button>
                <Button size="sm" variant="secondary" onClick={() => openStats(row)}>Stats</Button>
                <Button size="sm" onClick={() => { setEditing(row); setCreating(false); setForm({ name: row.name, description: row.description || "", headDoctorId: row.headDoctor?.id ? String(row.headDoctor.id) : "" }); }}>Edit</Button>
                <Button size="sm" variant="danger" onClick={() => removeDepartment(row)}>Delete</Button>
              </div>
            ) },
          ]}
        />
      </Card>

      <Modal open={creating || !!editing} title={editing ? "Update department" : "Create department"} onClose={() => { setCreating(false); setEditing(null); }}>
        <form onSubmit={submitDepartment} className="space-y-4">
          <Input label="Name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          <Select label="Head doctor" value={form.headDoctorId}
            onChange={(e) => setForm((p) => ({ ...p, headDoctorId: e.target.value }))}
            placeholder="None"
            options={doctors.filter((d) => !editing || String(d.department?.id) === String(editing.id))
              .map((d) => ({ value: String(d.id), label: `Dr. ${d.user?.name}` }))} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</Button>
            <Button type="submit" loading={busy}>Save department</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!clinicsFor} title={`Clinic rooms · ${clinicsFor?.name || ""}`} onClose={() => setClinicsFor(null)}>
        <form onSubmit={addClinic} className="grid gap-3 sm:grid-cols-2">
          <Input label="Room identifier" required value={clinicForm.roomIdentifier}
            onChange={(e) => setClinicForm((p) => ({ ...p, roomIdentifier: e.target.value }))} />
          <Input label="Location" value={clinicForm.location}
            onChange={(e) => setClinicForm((p) => ({ ...p, location: e.target.value }))} />
          <div className="sm:col-span-2"><Button size="sm" type="submit" loading={busy}>Add clinic room</Button></div>
        </form>
        <ul className="mt-4 space-y-2">
          {clinics.map((clinic) => (
            <li key={clinic.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs">
              <span>{clinic.roomIdentifier} · {clinic.location || "No location"}</span>
              <Button size="sm" variant="ghost" onClick={() => removeClinic(clinic)}>Remove</Button>
            </li>
          ))}
          {clinics.length === 0 && <li className="py-3 text-center text-xs text-gray-400">No clinic rooms yet.</li>}
        </ul>
      </Modal>
    </div>
  );
}
