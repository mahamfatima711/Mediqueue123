import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Table, SearchBar } from "../../components/ui/Table";
import { Input, Textarea } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { PageHeader, Spinner, ErrorState, EmptyState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import doctorService from "../../services/doctorService";
import { formatDate, todayLocal, addDaysLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";

// Admin leave/block oversight across every doctor, with affected-appointment worklists.
export default function AdminSchedules() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [scheduleBundle, setScheduleBundle] = useState(null);
  const [leaveForm, setLeaveForm] = useState({ fromDate: "", toDate: "", reason: "" });
  const [blockForm, setBlockForm] = useState({ date: "", fromTime: "", toTime: "", reason: "" });
  const [affected, setAffected] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      setDoctors(await doctorService.listDoctors());
    } catch (err) {
      setError(errorMessage(err, "Could not load doctors."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openDoctor = async (doctor) => {
    setSelected(doctor);
    setAffected([]);
    try {
      setScheduleBundle(await doctorService.getSchedule(doctor.id));
    } catch (err) {
      toast.error(errorMessage(err, "Could not load this doctor's schedule."));
    }
  };

  const addLeave = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await doctorService.createLeave(selected.id, leaveForm);
      setAffected(data.affectedAppointments || []);
      setLeaveForm({ fromDate: "", toDate: "", reason: "" });
      toast.success("Leave recorded.");
      setScheduleBundle(await doctorService.getSchedule(selected.id));
    } catch (err) {
      toast.error(errorMessage(err, "Leave creation failed."));
    } finally {
      setBusy(false);
    }
  };

  const addBlock = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await doctorService.createBlock(selected.id, blockForm);
      setAffected(data.affectedAppointments || []);
      setBlockForm({ date: "", fromTime: "", toTime: "", reason: "" });
      toast.success("Block recorded.");
      setScheduleBundle(await doctorService.getSchedule(selected.id));
    } catch (err) {
      toast.error(errorMessage(err, "Block creation failed."));
    } finally {
      setBusy(false);
    }
  };

  const removeLeave = async (leaveId) => {
    try {
      await doctorService.deleteLeave(selected.id, leaveId);
      setScheduleBundle(await doctorService.getSchedule(selected.id));
      toast.success("Leave removed.");
    } catch (err) {
      toast.error(errorMessage(err, "Leave removal failed."));
    }
  };

  const removeBlock = async (blockId) => {
    try {
      await doctorService.deleteBlock(selected.id, blockId);
      setScheduleBundle(await doctorService.getSchedule(selected.id));
      toast.success("Block removed.");
    } catch (err) {
      toast.error(errorMessage(err, "Block removal failed."));
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const filtered = doctors.filter((d) => (d.user?.name || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Leave & schedule oversight" subtitle="Review any doctor's weekly schedule and record leave or blocks hospital-wide." />

      <Card padded={false} actions={<div className="w-56"><SearchBar value={search} onChange={setSearch} placeholder="Search doctor…" /></div>}>
        <Table
          rows={filtered}
          columns={[
            { key: "name", label: "Doctor", render: (row) => `Dr. ${row.user?.name}` },
            { key: "department", label: "Department", render: (row) => row.department?.name || "—" },
            { key: "actions", label: "", align: "right", render: (row) => (
              <Button size="sm" variant="secondary" onClick={() => openDoctor(row)}>Open schedule</Button>
            ) },
          ]}
        />
      </Card>

      <Modal open={!!selected} title={`Schedule · Dr. ${selected?.user?.name || ""}`} onClose={() => setSelected(null)} wide>
        {scheduleBundle && (
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-gray-500">Weekly windows</p>
              {scheduleBundle.schedule.length === 0 ? <EmptyState title="No weekly windows configured" /> : (
                <ul className="space-y-1 text-xs text-gray-600">
                  {scheduleBundle.schedule.map((row) => (
                    <li key={row.id} className="flex justify-between rounded border border-gray-100 px-3 py-1">
                      <span>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][row.weekday]}</span>
                      <span>{String(row.fromTime).slice(0, 5)} – {String(row.toTime).slice(0, 5)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form onSubmit={addLeave} className="grid gap-3 sm:grid-cols-3">
              <Input label="Leave from" type="date" min={todayLocal()} required value={leaveForm.fromDate}
                onChange={(e) => setLeaveForm((p) => ({ ...p, fromDate: e.target.value }))} />
              <Input label="Leave to" type="date" min={leaveForm.fromDate || todayLocal()} required value={leaveForm.toDate}
                onChange={(e) => setLeaveForm((p) => ({ ...p, toDate: e.target.value }))} />
              <Input label="Reason" value={leaveForm.reason}
                onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))} />
              <div className="sm:col-span-3"><Button size="sm" type="submit" loading={busy}>Record leave</Button></div>
            </form>

            {scheduleBundle.leave.length > 0 && (
              <ul className="space-y-1 text-xs">
                {scheduleBundle.leave.map((row) => (
                  <li key={row.id} className="flex items-center justify-between rounded border border-gray-100 px-3 py-1">
                    <span>{formatDate(row.fromDate)} → {formatDate(row.toDate)} · {row.reason || "Leave"}</span>
                    <Button size="sm" variant="ghost" onClick={() => removeLeave(row.id)}>Remove</Button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={addBlock} className="grid gap-3 sm:grid-cols-4">
              <Input label="Block date" type="date" min={todayLocal()} max={addDaysLocal(120)} required value={blockForm.date}
                onChange={(e) => setBlockForm((p) => ({ ...p, date: e.target.value }))} />
              <Input label="From" type="time" required value={blockForm.fromTime}
                onChange={(e) => setBlockForm((p) => ({ ...p, fromTime: e.target.value }))} />
              <Input label="To" type="time" required value={blockForm.toTime}
                onChange={(e) => setBlockForm((p) => ({ ...p, toTime: e.target.value }))} />
              <Input label="Reason" value={blockForm.reason}
                onChange={(e) => setBlockForm((p) => ({ ...p, reason: e.target.value }))} />
              <div className="sm:col-span-4"><Button size="sm" type="submit" loading={busy}>Add block</Button></div>
            </form>

            {scheduleBundle.blocks.length > 0 && (
              <ul className="space-y-1 text-xs">
                {scheduleBundle.blocks.map((row) => (
                  <li key={row.id} className="flex items-center justify-between rounded border border-gray-100 px-3 py-1">
                    <span>{formatDate(row.date)} · {String(row.fromTime).slice(0, 5)}–{String(row.toTime).slice(0, 5)} · {row.reason || "Blocked"}</span>
                    <Button size="sm" variant="ghost" onClick={() => removeBlock(row.id)}>Remove</Button>
                  </li>
                ))}
              </ul>
            )}

            {affected.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-700">Affected appointments — reschedule worklist</p>
                <ul className="mt-2 space-y-1 text-xs text-amber-800">
                  {affected.map((row) => (
                    <li key={row.id}>#{row.id} · {formatDate(row.appointmentDate)} · {String(row.appointmentTime).slice(0, 5)} · {row.patientName || ""}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
