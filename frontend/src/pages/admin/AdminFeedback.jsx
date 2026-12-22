import { useEffect, useState } from "react";
import Card from "../../components/ui/Card";
import { Table } from "../../components/ui/Table";
import { StatCard } from "../../components/ui/Card";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import feedbackService from "../../services/feedbackService";
import { formatDate } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function AdminFeedback() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [overall, setOverall] = useState(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const data = await feedbackService.allFeedback();
      setRows(data.feedback || []);
      setOverall(data.overall || null);
    } catch (err) {
      setError(errorMessage(err, "Could not load feedback."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Patient feedback" subtitle="Satisfaction ratings and comments collected after completed visits." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Responses" value={rows.length} tone="blue" />
        <StatCard label="Average rating" value={overall?.average ?? "—"} tone="green" />
        <StatCard label="With comments" value={rows.filter((r) => r.comment).length} tone="gray" />
        <StatCard label="Five-star responses" value={rows.filter((r) => Number(r.rating) === 5).length} tone="amber" />
      </div>

      <Card className="mt-4" title="All feedback" subtitle="Respondent identity is never exposed to doctors." padded={false}>
        <Table rows={rows}
          columns={[
            { key: "rating", label: "Rating", render: (row) => "★".repeat(Number(row.rating)) + "☆".repeat(5 - Number(row.rating)) },
            { key: "comment", label: "Comment", render: (row) => row.comment || "—" },
            { key: "doctor", label: "Doctor", render: (row) => `Dr. ${row.appointment?.doctor?.user?.name || "—"}` },
            { key: "department", label: "Department", render: (row) => row.appointment?.doctor?.department?.name || "—" },
            { key: "created", label: "Submitted", render: (row) => formatDate(row.createdAt) },
          ]}
          emptyMessage="No feedback submitted yet." />
      </Card>
    </div>
  );
}
