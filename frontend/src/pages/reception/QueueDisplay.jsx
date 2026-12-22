import { useCallback, useEffect, useState } from "react";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import departmentService from "../../services/departmentService";
import queueService from "../../services/queueService";
import { QUEUE_STATUS } from "../../utils/constants";
import { minutesLabel } from "../../utils/date";
import { errorMessage } from "../../utils/format";
import useQueueLive from "../../hooks/useQueueLive";

// Waiting-room display: department queues with current/next tokens.
export default function QueueDisplay() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [selected, setSelected] = useState("");
  const [board, setBoard] = useState(null);

  const refresh = useCallback(async () => {
    try {
      if (!selected) { setBoard(null); return; }
      setBoard(await queueService.forDepartment(selected));
    } catch (err) {
      setError(errorMessage(err, "Could not load the department queue."));
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => {
    departmentService.listDepartments().then((rows) => {
      setDepartments(rows || []);
      if (rows?.length) setSelected(String(rows[0].id));
    }).catch(() => setDepartments([]));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useQueueLive({ room: selected ? `department:${selected}` : null, onEvent: refresh });

  if (loading && !departments.length) return <Spinner />;

  const entries = board?.queue || [];
  const current = entries.find((e) => e.status === "in_consultation") || null;
  const next = entries.find((e) => e.status === "waiting") || null;

  return (
    <div>
      <PageHeader title="Queue display" subtitle="Live department board for the waiting room — updates in real time over Socket.IO."
        actions={
          <select value={selected} onChange={(e) => setSelected(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            {departments.map((d) => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
          </select>
        } />

      {error && <ErrorState message={error} onRetry={refresh} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Now serving" subtitle="Token currently in consultation.">
          {current ? (
            <div className="rounded-xl border border-purple-200 bg-purple-50 p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-purple-700">Token</p>
              <p className="mt-1 text-6xl font-black text-gray-900">#{current.tokenNumber}</p>
              <p className="mt-2 text-sm text-gray-700">Dr. {current.doctor?.user?.name}</p>
            </div>
          ) : <EmptyState title="No consultation in progress" />}
        </Card>

        <Card title="Next up" subtitle="Highest-priority waiting token.">
          {next ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Token</p>
              <p className="mt-1 text-6xl font-black text-gray-900">#{next.tokenNumber}</p>
              <p className="mt-2 text-sm text-gray-700">Dr. {next.doctor?.user?.name} · est. wait {minutesLabel(next.waitingMinutes)}</p>
            </div>
          ) : <EmptyState title="Queue is empty" />}
        </Card>
      </div>

      <Card className="mt-4" title="Department queue" subtitle="Waiting patients in call order.">
        {entries.length === 0 && <EmptyState title="No tokens issued in this department today" />}
        <ul className="space-y-2">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 px-4 py-2.5">
              <p className="text-sm font-semibold text-gray-800">#{entry.tokenNumber} · Dr. {entry.doctor?.user?.name}</p>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">Est. wait {minutesLabel(entry.waitingMinutes)}</span>
                <StatusBadge status={entry.status} map={QUEUE_STATUS} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
