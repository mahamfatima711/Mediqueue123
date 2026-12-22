import { useEffect, useState } from "react";
import Card from "../../components/ui/Card";
import { Table } from "../../components/ui/Table";
import { BarChartCard, DonutChartCard, LineChartCard } from "../../components/charts/ChartCards";
import { StatCard } from "../../components/ui/Card";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import adminService from "../../services/adminService";
import { percent } from "../../utils/format";
import { errorMessage } from "../../utils/format";

const periods = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState("monthly");
  const [anchor, setAnchor] = useState("");
  const [data, setData] = useState(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      setData(await adminService.analytics({ period, anchor: anchor || undefined }));
    } catch (err) {
      setError(errorMessage(err, "Could not load analytics."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [period, anchor]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Analytics" subtitle={`Window ${data?.from} → ${data?.to}. Every figure derives from live operational rows.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {periods.map((option) => (
              <button key={option.value} onClick={() => setPeriod(option.value)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${period === option.value ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-600"}`}>
                {option.label}
              </button>
            ))}
            <input type="date" value={anchor} onChange={(e) => setAnchor(e.target.value)}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs" />
          </div>
        } />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Appointments" value={data?.totals?.appointments} tone="blue" />
        <StatCard label="Completion rate" value={percent(data?.rates?.completionPercent)} tone="green" />
        <StatCard label="No-show rate" value={percent(data?.rates?.noShowPercent)} tone="red" />
        <StatCard label="Cancellation rate" value={percent(data?.rates?.cancellationPercent)} tone="gray" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Appointment trend">
          <LineChartCard data={data?.trend || []} xKey="date"
            lines={[{ key: "total", label: "Booked" }, { key: "completed", label: "Completed" }, { key: "cancelled", label: "Cancelled" }]} />
        </Card>

        <Card title="Walk-in vs scheduled">
          <DonutChartCard data={[
            { name: "Online", value: data?.sourceMix?.online || 0 },
            { name: "Walk-in", value: data?.sourceMix?.walkIn || 0 },
          ]} />
        </Card>

        <Card title="Doctor workload" subtitle="Booked vs completed visits.">
          <BarChartCard data={(data?.workload || []).slice(0, 8)} xKey="name"
            bars={[{ key: "booked", label: "Booked" }, { key: "completed", label: "Completed" }, { key: "noShows", label: "No-shows" }]} />
        </Card>

        <Card title="Department utilization" subtitle="Delivered vs scheduled minutes.">
          <BarChartCard data={data?.utilization || []} xKey="name"
            bars={[{ key: "deliveredMinutes", label: "Delivered (min)" }, { key: "scheduledCapacityMinutes", label: "Scheduled (min)" }]} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Waiting time by doctor" padded={false}>
          <Table rows={data?.waitingTime?.byDoctor || []}
            columns={[
              { key: "name", label: "Doctor" },
              { key: "averageMinutes", label: "Average wait (min)" },
              { key: "p90Minutes", label: "p90 (min)" },
            ]}
            emptyMessage="No completed queue samples in this window." />
        </Card>

        <Card title="Doctor ratings in window" padded={false}>
          <Table rows={data?.workload || []}
            columns={[
              { key: "name", label: "Doctor" },
              { key: "department", label: "Department", render: (row) => row.department || "—" },
              { key: "feedback", label: "Rating", render: (row) =>
                row.feedback?.count ? `${row.feedback.average} (${row.feedback.count})` : "—" },
            ]} />
        </Card>
      </div>
    </div>
  );
}
