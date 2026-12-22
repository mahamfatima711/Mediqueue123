import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import doctorService from "../../services/doctorService";
import { todayLocal, addDaysLocal, formatDate } from "../../utils/date";
import { WEEKDAYS } from "../../utils/constants";
import { errorMessage } from "../../utils/format";

const emptyWindow = { weekday: 1, from: "09:00", to: "17:00" };

export default function DoctorSchedule() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctorId, setDoctorId] = useState(null);
  const [windows, setWindows] = useState([{ ...emptyWindow }]);
  const [scheduleRows, setScheduleRows] = useState([]);
  const [leave, setLeave] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [affected, setAffected] = useState(null);
  const [leaveForm, setLeaveForm] = useState({ fromDate: "", toDate: "", reason: "" });
  const [blockForm, setBlockForm] = useState({ date: "", fromTime: "", toTime: "", reason: "" });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const profile = await doctorService.myProfile();
      setDoctorId(profile.doctor.id);
      setScheduleRows(profile.schedule || []);
      if ((profile.schedule || []).length) {
        setWindows(profile.schedule.map((row) => ({
          weekday: row.weekday, from: String(row.fromTime).slice(0, 5), to: String(row.toTime).slice(0, 5),
        })));
      }
      setLeave(await doctorService.listLeave(profile.doctor.id));
      setBlocks(await doctorService.listBlocks(profile.doctor.id));
    } catch (err) {
      setError(errorMessage(err, "Could not load your schedule."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const setWindow = (index, key) => (event) => setWindows((prev) =>
    prev.map((row, i) => (i === index ? { ...row, [key]: event.target.value } : row)));

  const saveWeekly = async () => {
    setBusy(true);
    try {
      const data = await doctorService.replaceSchedule(doctorId, windows.map((w) => ({
        weekday: Number(w.weekday), from: w.from, to: w.to,
      })));
      setAffected(data.affectedAppointments || []);
      toast.success("Weekly schedule saved.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Schedule save failed."));
    } finally {
      setBusy(false);
    }
  };

  const addLeave = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await doctorService.createLeave(doctorId, leaveForm);
      setAffected(data.affectedAppointments || []);
      toast.success("Leave recorded — affected appointments listed for rescheduling.");
      setLeaveForm({ fromDate: "", toDate: "", reason: "" });
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Leave creation failed."));
    } finally {
      setBusy(false);
    }
  };

  const removeLeave = async (leaveId) => {
    try {
      await doctorService.deleteLeave(doctorId, leaveId);
      toast.success("Leave removed.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Leave removal failed."));
    }
  };

  const addBlock = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await doctorService.createBlock(doctorId, blockForm);
      setAffected(data.affectedAppointments || []);
      toast.success("Schedule block recorded.");
      setBlockForm({ date: "", fromTime: "", toTime: "", reason: "" });
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Block creation failed."));
    } finally {
      setBusy(false);
    }
  };

  const removeBlock = async (blockId) => {
    try {
      await doctorService.deleteBlock(doctorId, blockId);
      toast.success("Block removed.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Block removal failed."));
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Schedule & leave" subtitle="Weekly availability windows, blocked periods, and leave entries. Booking is revalidated against every rule." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Weekly availability" subtitle={`Currently ${scheduleRows.length} window(s) configured`}>
          <div className="space-y-3">
            {windows.map((row, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-3">
                <select value={row.weekday} onChange={setWindow(index, "weekday")}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
                  {WEEKDAYS.map((label, weekday) => <option key={weekday} value={weekday}>{label}</option>)}
                </select>
                <Input label="From" type="time" value={row.from} onChange={setWindow(index, "from")} />
                <Input label="To" type="time" value={row.to} onChange={setWindow(index, "to")} />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setWindows((prev) => [...prev, { ...emptyWindow }])}>Add window</Button>
            <Button size="sm" variant="ghost" disabled={windows.length <= 1}
              onClick={() => setWindows((prev) => prev.slice(0, -1))}>Remove last</Button>
            <Button size="sm" loading={busy} onClick={saveWeekly}>Save weekly schedule</Button>
          </div>
        </Card>

        <Card title="Leave entries">
          <form onSubmit={addLeave} className="grid gap-3 sm:grid-cols-2">
            <Input label="From date" type="date" min={todayLocal()} required value={leaveForm.fromDate}
              onChange={(e) => setLeaveForm((p) => ({ ...p, fromDate: e.target.value }))} />
            <Input label="To date" type="date" min={leaveForm.fromDate || todayLocal()} required value={leaveForm.toDate}
              onChange={(e) => setLeaveForm((p) => ({ ...p, toDate: e.target.value }))} />
            <Input label="Reason" className="sm:col-span-2" value={leaveForm.reason}
              onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))} />
            <div className="sm:col-span-2"><Button size="sm" type="submit" loading={busy}>Record leave</Button></div>
          </form>
          {leave.length === 0 ? <EmptyState title="No leave recorded" /> : (
            <ul className="mt-4 space-y-2">
              {leave.map((row) => (
                <li key={row.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs">
                  <span>{formatDate(row.fromDate)} → {formatDate(row.toDate)} · {row.reason || "Leave"}</span>
                  <Button size="sm" variant="ghost" onClick={() => removeLeave(row.id)}>Remove</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Schedule blocks">
          <form onSubmit={addBlock} className="grid gap-3 sm:grid-cols-2">
            <Input label="Date" type="date" min={todayLocal()} max={addDaysLocal(90)} required value={blockForm.date}
              onChange={(e) => setBlockForm((p) => ({ ...p, date: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <Input label="From" type="time" required value={blockForm.fromTime}
                onChange={(e) => setBlockForm((p) => ({ ...p, fromTime: e.target.value }))} />
              <Input label="To" type="time" required value={blockForm.toTime}
                onChange={(e) => setBlockForm((p) => ({ ...p, toTime: e.target.value }))} />
            </div>
            <Input label="Reason" className="sm:col-span-2" value={blockForm.reason}
              onChange={(e) => setBlockForm((p) => ({ ...p, reason: e.target.value }))} />
            <div className="sm:col-span-2"><Button size="sm" type="submit" loading={busy}>Add block</Button></div>
          </form>
          {blocks.length === 0 ? <EmptyState title="No blocks recorded" /> : (
            <ul className="mt-4 space-y-2">
              {blocks.map((row) => (
                <li key={row.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs">
                  <span>{formatDate(row.date)} · {String(row.fromTime).slice(0, 5)}–{String(row.toTime).slice(0, 5)} · {row.reason || "Blocked"}</span>
                  <Button size="sm" variant="ghost" onClick={() => removeBlock(row.id)}>Remove</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Affected appointments" subtitle="Listed for rescheduling — nothing is auto-cancelled.">
          {!affected && <EmptyState title="No schedule change pending review" />}
          {affected && affected.length === 0 && <EmptyState title="Last change affected no appointments" />}
          {affected && affected.length > 0 && (
            <ul className="space-y-2 text-xs text-gray-600">
              {affected.map((row) => (
                <li key={row.id} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                  #{row.id} · {formatDate(row.appointmentDate)} at {String(row.appointmentTime).slice(0, 5)}
                  {row.patientName ? ` · ${row.patientName}` : ""}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
