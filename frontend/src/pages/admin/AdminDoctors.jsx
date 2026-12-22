import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Table, SearchBar } from "../../components/ui/Table";
import { Modal } from "../../components/ui/Modal";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import doctorService from "../../services/doctorService";
import departmentService from "../../services/departmentService";
import { errorMessage } from "../../utils/format";
import { WEEKDAYS } from "../../utils/constants";

const blank = {
  name: "", email: "", password: "", phone: "", departmentId: "", licenseNumber: "",
  experienceYears: "", consultationFee: "", consultationDurationMinutes: "", maxPatientsPerDay: "",
  bio: "", availableFrom: "", availableTo: "",
  weeklySchedule: [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, from: "09:00", to: "17:00" })),
};

export default function AdminDoctors() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(blank);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      setDoctors(await doctorService.listDoctors());
      setDepartments(await departmentService.listDepartments());
    } catch (err) {
      setError(errorMessage(err, "Could not load doctors."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setWindow = (index, key) => (event) => setForm((prev) => ({
    ...prev,
    weeklySchedule: prev.weeklySchedule.map((row, i) => (i === index ? { ...row, [key]: event.target.value } : row)),
  }));

  const submitCreate = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await doctorService.createDoctorAccount({
        name: form.name, email: form.email, password: form.password, phone: form.phone || undefined,
        departmentId: form.departmentId ? Number(form.departmentId) : undefined,
        licenseNumber: form.licenseNumber || undefined,
        experienceYears: form.experienceYears ? Number(form.experienceYears) : undefined,
        consultationFee: form.consultationFee ? Number(form.consultationFee) : undefined,
        consultationDurationMinutes: form.consultationDurationMinutes ? Number(form.consultationDurationMinutes) : undefined,
        maxPatientsPerDay: form.maxPatientsPerDay ? Number(form.maxPatientsPerDay) : undefined,
        availableFrom: form.availableFrom || undefined,
        availableTo: form.availableTo || undefined,
        weeklySchedule: form.weeklySchedule,
      });
      setCreating(false); setForm({ ...blank });
      toast.success("Doctor account created — credentials shown once in the toast.");
      toast.info(`${form.email} / ${form.password}`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Doctor creation failed."));
    } finally {
      setBusy(false);
    }
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await doctorService.updateDoctor(editing.id, {
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        licenseNumber: form.licenseNumber || undefined,
        experienceYears: form.experienceYears ? Number(form.experienceYears) : undefined,
        consultationFee: form.consultationFee ? Number(form.consultationFee) : undefined,
        consultationDurationMinutes: form.consultationDurationMinutes ? Number(form.consultationDurationMinutes) : undefined,
        maxPatientsPerDay: form.maxPatientsPerDay ? Number(form.maxPatientsPerDay) : undefined,
        bio: form.bio || undefined,
      });
      setEditing(null);
      toast.success("Doctor updated.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Doctor update failed."));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const filtered = doctors.filter((d) => (d.user?.name || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Doctors" subtitle="Create practitioner accounts with weekly schedules, then manage departments and capacity."
        actions={<Button size="sm" onClick={() => { setCreating(true); setEditing(null); setForm({ ...blank }); }}>Create doctor</Button>} />

      <Card padded={false} actions={<div className="w-56"><SearchBar value={search} onChange={setSearch} placeholder="Search doctor…" /></div>}>
        <Table
          rows={filtered}
          columns={[
            { key: "name", label: "Doctor", render: (row) => (
              <div>
                <p className="font-semibold text-gray-800">Dr. {row.user?.name}</p>
                <p className="text-xs text-gray-500">{row.user?.email}</p>
              </div>
            ) },
            { key: "department", label: "Department", render: (row) => row.department?.name || "—" },
            { key: "duration", label: "Visit length", render: (row) => `${row.consultationDurationMinutes || 30} min` },
            { key: "capacity", label: "Daily cap", render: (row) => row.maxPatientsPerDay ?? 20 },
            { key: "rating", label: "Rating", render: (row) => row.rating?.count ? `${row.rating.average} (${row.rating.count})` : "—" },
            { key: "actions", label: "", align: "right", render: (row) => (
              <Button size="sm" variant="secondary" onClick={() => {
                setEditing(row); setCreating(false);
                setForm({
                  ...blank,
                  departmentId: row.department?.id ? String(row.department.id) : "",
                  licenseNumber: row.licenseNumber || "",
                  experienceYears: row.experienceYears ?? "",
                  consultationFee: row.consultationFee ?? "",
                  consultationDurationMinutes: row.consultationDurationMinutes ?? "",
                  maxPatientsPerDay: row.maxPatientsPerDay ?? "",
                  bio: row.bio || "",
                });
              }}>Edit</Button>
            ) },
          ]}
        />
      </Card>

      <Modal open={creating} title="Create doctor account" onClose={() => setCreating(false)} wide>
        <form onSubmit={submitCreate} className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name *" value={form.name} onChange={set("name")} />
          <Input label="Email *" type="email" value={form.email} onChange={set("email")} />
          <Input label="Temporary password *" value={form.password} onChange={set("password")} />
          <Input label="Phone" value={form.phone} onChange={set("phone")} />
          <Select label="Department" value={form.departmentId} onChange={set("departmentId")} placeholder="Unassigned"
            options={departments.map((d) => ({ value: String(d.id), label: d.name }))} />
          <Input label="License number" value={form.licenseNumber} onChange={set("licenseNumber")} />
          <Input label="Experience (years)" type="number" min={0} value={form.experienceYears} onChange={set("experienceYears")} />
          <Input label="Consultation fee" type="number" min={0} value={form.consultationFee} onChange={set("consultationFee")} />
          <Input label="Visit duration (minutes)" type="number" min={5} value={form.consultationDurationMinutes} onChange={set("consultationDurationMinutes")} />
          <Input label="Max patients per day" type="number" min={1} value={form.maxPatientsPerDay} onChange={set("maxPatientsPerDay")} />
          <Input label="Fallback from" type="time" value={form.availableFrom} onChange={set("availableFrom")} />
          <Input label="Fallback to" type="time" value={form.availableTo} onChange={set("availableTo")} />
          <Textarea className="sm:col-span-2" label="Bio" value={form.bio} onChange={set("bio")} />
          <div className="sm:col-span-2">
            <p className="mb-2 text-xs font-semibold text-gray-600">Weekly schedule windows</p>
            <div className="space-y-2">
              {form.weeklySchedule.map((row, index) => (
                <div key={row.weekday} className="grid grid-cols-3 items-center gap-2">
                  <span className="text-xs text-gray-500">{WEEKDAYS[row.weekday]}</span>
                  <Input type="time" value={row.from} onChange={setWindow(index, "from")} />
                  <Input type="time" value={row.to} onChange={setWindow(index, "to")} />
                </div>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setCreating(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Create doctor</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!editing} title="Update doctor" onClose={() => setEditing(null)}>
        <form onSubmit={submitEdit} className="grid gap-4 sm:grid-cols-2">
          <Select label="Department" value={form.departmentId} onChange={set("departmentId")} placeholder="Unassigned"
            options={departments.map((d) => ({ value: String(d.id), label: d.name }))} />
          <Input label="License number" value={form.licenseNumber} onChange={set("licenseNumber")} />
          <Input label="Experience (years)" type="number" min={0} value={form.experienceYears} onChange={set("experienceYears")} />
          <Input label="Consultation fee" type="number" min={0} value={form.consultationFee} onChange={set("consultationFee")} />
          <Input label="Visit duration (minutes)" type="number" min={5} value={form.consultationDurationMinutes} onChange={set("consultationDurationMinutes")} />
          <Input label="Max patients per day" type="number" min={1} value={form.maxPatientsPerDay} onChange={set("maxPatientsPerDay")} />
          <Textarea className="sm:col-span-2" label="Bio" value={form.bio} onChange={set("bio")} />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" loading={busy}>Save changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
