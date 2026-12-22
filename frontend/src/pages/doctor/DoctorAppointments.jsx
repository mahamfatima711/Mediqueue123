import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { SearchBar } from "../../components/ui/Table";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import doctorService from "../../services/doctorService";
import { APPOINTMENT_STATUS } from "../../utils/constants";
import { formatDate, formatTime, todayLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function DoctorAppointments() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState("all");

  const load = async () => {
    setLoading(true); setError(null);
    try {
      setAppointments(await doctorService.myAppointments());
    } catch (err) {
      setError(errorMessage(err, "Could not load appointments."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const today = todayLocal();
  const rows = appointments
    .filter((a) => scope === "all" ? true : scope === "today" ? a.appointmentDate === today : a.appointmentDate === scope)
    .filter((a) => (a.patient?.user?.name || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="My appointments" subtitle="Full visit list with status, source, and follow-up linkage." />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-[220px] flex-1"><SearchBar value={search} onChange={setSearch} placeholder="Search patient…" /></div>
        <div className="flex gap-2">
          {["all", "today", "past"].map((key) => (
            <button key={key} onClick={() => setScope(key === "past" ? "" : key)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${scope === (key === "past" ? "" : key) ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-600"}`}>
              {key === "all" ? "All" : key === "today" ? "Today" : "By date"}
            </button>
          ))}
        </div>
      </div>

      <Card>
        {rows.length === 0 ? <EmptyState title="No appointments match" /> : (
          <ul className="divide-y divide-gray-100">
            {rows.map((appointment) => (
              <li key={appointment.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{appointment.patient?.user?.name}</p>
                  <p className="text-xs text-gray-500">
                    {formatDate(appointment.appointmentDate)} at {formatTime(appointment.appointmentTime)} ·
                    {" "}{appointment.source === "walk_in" ? "Walk-in" : "Online"}
                    {appointment.followUpOfId ? ` · follow-up of #${appointment.followUpOfId}` : ""}
                  </p>
                  {appointment.reason && <p className="text-xs text-gray-400">{appointment.reason}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={appointment.status} map={APPOINTMENT_STATUS} />
                  <Link to={`/doctor/consultations/${appointment.id}`}>
                    <Button size="sm" variant="secondary">Open</Button>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
