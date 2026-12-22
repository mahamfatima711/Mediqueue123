import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Table, SearchBar, Pagination } from "../../components/ui/Table";
import { Modal } from "../../components/ui/Modal";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import patientService from "../../services/patientService";
import { BLOOD_GROUPS, GENDERS } from "../../utils/constants";
import { formatDate } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function ReceptionPatients() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({});
  const limit = 10;

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const data = await patientService.listPatients({ page, limit, search: search || undefined });
      setRows(data.patients || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(errorMessage(err, "Could not load patients."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const openDetail = async (patientId) => {
    try {
      setDetail(await patientService.getPatient(patientId));
    } catch (err) {
      toast.error(errorMessage(err, "Could not open the patient record."));
    }
  };

  const openEdit = (patient) => {
    setEditing(patient);
    setForm({
      name: patient.user?.name || "", phone: patient.user?.phone || "",
      gender: patient.gender || "", bloodGroup: patient.bloodGroup || "",
      dateOfBirth: (patient.dateOfBirth || "").slice(0, 10),
      address: patient.address || "", emergencyContact: patient.emergencyContact || "",
      medicalHistory: patient.medicalHistory || "",
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await patientService.updatePatient(editing.id, form);
      setEditing(null);
      toast.success("Patient updated.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Update failed."));
    } finally {
      setBusy(false);
    }
  };

  if (loading && rows.length === 0 && !error) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Patients" subtitle="Search, review, and update registered patients at the front desk." />

      <Card padded={false} actions={<div className="w-56"><SearchBar value={search} onChange={setSearch} placeholder="Search name, email, phone…" /></div>}>
        <Table
          loading={loading}
          rows={rows}
          emptyMessage="No patients match this search."
          columns={[
            { key: "name", label: "Patient", render: (row) => (
              <div>
                <p className="font-semibold text-gray-800">{row.user?.name}</p>
                <p className="text-xs text-gray-500">{row.user?.email}</p>
              </div>
            ) },
            { key: "phone", label: "Phone", render: (row) => row.user?.phone || "—" },
            { key: "gender", label: "Gender", render: (row) => row.gender || "—" },
            { key: "dob", label: "Date of birth", render: (row) => row.dateOfBirth ? formatDate(row.dateOfBirth) : "—" },
            { key: "created", label: "Registered", render: (row) => formatDate(row.createdAt) },
            { key: "actions", label: "", align: "right", render: (row) => (
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={() => openDetail(row.id)}>View</Button>
                <Button size="sm" onClick={() => openEdit(row)}>Edit</Button>
              </div>
            ) },
          ]}
          footer={<Pagination page={page} limit={limit} total={total} onPage={setPage} />}
        />
      </Card>

      <Modal open={!!detail} title="Patient record" onClose={() => setDetail(null)} wide>
        {detail && (
          <div className="space-y-4 text-sm text-gray-700">
            <div className="grid gap-2 sm:grid-cols-2">
              <p><strong>Name:</strong> {detail.patient.user?.name}</p>
              <p><strong>Email:</strong> {detail.patient.user?.email}</p>
              <p><strong>Phone:</strong> {detail.patient.user?.phone || "—"}</p>
              <p><strong>Gender:</strong> {detail.patient.gender || "—"}</p>
              <p><strong>Blood group:</strong> {detail.patient.bloodGroup || "—"}</p>
              <p><strong>DOB:</strong> {detail.patient.dateOfBirth ? formatDate(detail.patient.dateOfBirth) : "—"}</p>
              <p><strong>Emergency contact:</strong> {detail.patient.emergencyContact || "—"}</p>
              <p><strong>Visits:</strong> {detail.reliability?.total ?? "—"}</p>
              <p><strong>No-shows:</strong> {detail.reliability?.noShows ?? "—"}</p>
              <p><strong>Cancellations:</strong> {detail.reliability?.cancelled ?? "—"}</p>
            </div>
            {detail.patient.address && <p><strong>Address:</strong> {detail.patient.address}</p>}
            {detail.patient.medicalHistory && <p><strong>Medical history:</strong> {detail.patient.medicalHistory}</p>}
            <div>
              <p className="mb-1 text-xs font-semibold uppercase text-gray-500">Appointment history</p>
              <ul className="max-h-48 space-y-1 overflow-y-auto text-xs">
                {detail.appointments.map((appointment) => (
                  <li key={appointment.id} className="rounded border border-gray-100 px-2 py-1">
                    {formatDate(appointment.appointmentDate)} · Dr. {appointment.doctor?.user?.name} · {appointment.status}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!editing} title="Update patient" onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={saveEdit} className="grid gap-3 sm:grid-cols-2">
            <Input label="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
            <Select label="Gender" value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))} placeholder="Select"
              options={GENDERS.map((g) => ({ value: g, label: g }))} />
            <Select label="Blood group" value={form.bloodGroup} onChange={(e) => setForm((p) => ({ ...p, bloodGroup: e.target.value }))} placeholder="Select"
              options={BLOOD_GROUPS.map((b) => ({ value: b, label: b }))} />
            <Input label="Date of birth" type="date" value={form.dateOfBirth} onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))} />
            <Input label="Emergency contact" value={form.emergencyContact} onChange={(e) => setForm((p) => ({ ...p, emergencyContact: e.target.value }))} />
            <Textarea className="sm:col-span-2" label="Address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            <Textarea className="sm:col-span-2" label="Medical history" value={form.medicalHistory} onChange={(e) => setForm((p) => ({ ...p, medicalHistory: e.target.value }))} />
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" loading={busy}>Save changes</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
