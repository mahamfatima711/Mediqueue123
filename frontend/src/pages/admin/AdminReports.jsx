import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Table } from "../../components/ui/Table";
import { Input } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import adminService from "../../services/adminService";
import { percent } from "../../utils/format";
import { errorMessage } from "../../utils/format";

const kinds = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export default function AdminReports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState("daily");
  const [anchor, setAnchor] = useState("");
  const [report, setReport] = useState(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      setReport(await adminService.report(period, anchor || undefined));
    } catch (err) {
      setError(errorMessage(err, "Could not generate the report."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [period, anchor]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Periodic reports" subtitle="Daily, weekly, and monthly summaries computed from live data and printable as-is."
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            {kinds.map((kind) => (
              <button key={kind.value} onClick={() => setPeriod(kind.value)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${period === kind.value ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-600"}`}>
                {kind.label}
              </button>
            ))}
            <input type="date" value={anchor} onChange={(e) => setAnchor(e.target.value)}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs" />
            <Button size="sm" onClick={() => window.print()}>Print report</Button>
          </div>
        } />

      <div className="print-page space-y-4">
        <Card title={`${period[0].toUpperCase()}${period.slice(1)} appointment report`} subtitle={`Window ${report?.from} → ${report?.to}`}>
          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6 text-sm text-gray-700">
            {[
              ["Appointments", report?.totals?.appointments],
              ["Scheduled", report?.totals?.scheduled],
              ["Completed", report?.totals?.completed],
              ["Cancelled", report?.totals?.cancelled],
              ["No-shows", report?.totals?.noShows],
              ["Avg wait (min)", report?.averageWaitMinutes ?? "—"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{label}</p>
                <p className="mt-1 text-lg font-bold text-gray-900">{value ?? 0}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-600">
            <span>Completion {percent(report?.rates?.completionPercent)}</span>
            <span>No-show {percent(report?.rates?.noShowPercent)}</span>
            <span>Cancellation {percent(report?.rates?.cancellationPercent)}</span>
            <span>Online {report?.sourceMix?.online ?? 0} · Walk-in {report?.sourceMix?.walkIn ?? 0}</span>
            <span>Feedback avg {report?.feedback?.average ?? "—"} ({report?.feedback?.count ?? 0})</span>
          </div>
        </Card>

        <Card title="Per-doctor breakdown" padded={false}>
          <Table rows={report?.perDoctor || []}
            columns={[
              { key: "name", label: "Doctor" },
              { key: "department", label: "Department", render: (row) => row.department || "—" },
              { key: "booked", label: "Booked" },
              { key: "completed", label: "Completed" },
              { key: "noShows", label: "No-shows" },
              { key: "wait", label: "Avg wait", render: (row) => row.averageWaitMinutes ?? "—" },
              { key: "rating", label: "Rating", render: (row) => row.feedbackAverage ?? "—" },
            ]}
            emptyMessage="No doctor activity in this window." />
        </Card>

        <Card title="Per-department breakdown" padded={false}>
          <Table rows={report?.perDepartment || []}
            columns={[
              { key: "name", label: "Department" },
              { key: "appointments", label: "Appointments" },
              { key: "completed", label: "Completed" },
              { key: "noShows", label: "No-shows" },
              { key: "utilization", label: "Utilization", render: (row) => percent(row.utilizationPercent) },
            ]}
            emptyMessage="No department activity in this window." />
        </Card>
      </div>
    </div>
  );
}
