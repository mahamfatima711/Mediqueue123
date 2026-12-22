import { useEffect, useState } from "react";
import Card from "../../components/ui/Card";
import { Table, SearchBar, Pagination } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Input, Select } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import adminService from "../../services/adminService";
import { formatStamp } from "../../utils/date";
import { errorMessage } from "../../utils/format";

const entities = ["", "Appointment", "QueueEntry", "Consultation", "Prescription", "PrescriptionMedicine", "FollowUp", "Referral", "Feedback", "Department", "Clinic", "Doctor", "DoctorLeave", "ScheduleBlock", "DoctorSchedule", "User", "Settings"];

export default function AdminAudit() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ entity: "", action: "", actor: "", from: "", to: "" });
  const limit = 25;

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const data = await adminService.listAudit({
        page, limit,
        entity: filters.entity || undefined,
        action: filters.action || undefined,
        actor: filters.actor || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
      });
      setRows(data.audit || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(errorMessage(err, "Could not load the audit trail."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  if (loading && rows.length === 0 && !error) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Audit trail" subtitle="Append-only record of every tracked mutation — no update or delete path exists." />

      <Card padded={false} actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select className="w-44" value={filters.entity}
            onChange={(e) => setFilters((p) => ({ ...p, entity: e.target.value }))} placeholder="All entities"
            options={entities.filter(Boolean).map((value) => ({ value, label: value }))} />
          <Input className="w-32" placeholder="action" value={filters.action}
            onChange={(e) => setFilters((p) => ({ ...p, action: e.target.value }))} />
          <Input className="w-28" placeholder="actor id" value={filters.actor}
            onChange={(e) => setFilters((p) => ({ ...p, actor: e.target.value }))} />
          <Input className="w-36" type="date" value={filters.from}
            onChange={(e) => setFilters((p) => ({ ...p, from: e.target.value }))} />
          <Input className="w-36" type="date" value={filters.to}
            onChange={(e) => setFilters((p) => ({ ...p, to: e.target.value }))} />
          <button onClick={() => { setPage(1); load(); }}
            className="rounded-lg bg-gray-900 px-3 py-2 text-xs font-semibold text-white">Apply</button>
        </div>
      }>
        <Table
          loading={loading}
          rows={rows}
          emptyMessage="No audit rows match these filters."
          columns={[
            { key: "when", label: "When", render: (row) => formatStamp(row.createdAt) },
            { key: "actor", label: "Actor", render: (row) => (
              <div>
                <Badge tone="gray">{row.actorRole}</Badge>
                <span className="ml-2 text-xs text-gray-500">#{row.actorUserId ?? "system"}</span>
              </div>
            ) },
            { key: "entity", label: "Entity", render: (row) => `${row.entity} #${row.entityId}` },
            { key: "action", label: "Action", render: (row) => (
              <Badge tone={String(row.action).includes("cancel") || String(row.action).includes("delete") ? "red" : String(row.action).includes("create") ? "green" : "blue"}>
                {row.action}
              </Badge>
            ) },
            { key: "reason", label: "Reason", render: (row) => row.reason || "—" },
            { key: "changed", label: "Changed", render: (row) => {
              const prev = row.prev && Object.keys(row.prev).length;
              const next = row.next && Object.keys(row.next).length;
              return `${prev ? `prev(${Object.keys(row.prev).slice(0, 3).join(",")})` : "—"} → ${next ? `next(${Object.keys(row.next).slice(0, 3).join(",")})` : "—"}`;
            } },
          ]}
          footer={<Pagination page={page} limit={limit} total={total} onPage={setPage} />}
        />
      </Card>
    </div>
  );
}
