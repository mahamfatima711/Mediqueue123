import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import adminService from "../../services/adminService";
import { errorMessage } from "../../utils/format";

const labels = {
  reminderLeadMinutes: "Appointment reminder lead time (minutes)",
  noShowThreshold: "Repeat no-show flag threshold (count)",
};

export default function AdminSettings() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [values, setValues] = useState({});

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const rows = await adminService.getSettings();
      const map = {};
      (rows || []).forEach((row) => { map[row.key] = row.value; });
      setValues(map);
    } catch (err) {
      setError(errorMessage(err, "Could not load settings."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async (key) => {
    try {
      await adminService.updateSetting(key, Number(values[key]));
      toast.success(`${labels[key]} updated.`);
    } catch (err) {
      toast.error(errorMessage(err, "Setting update failed."));
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="System settings" subtitle="Hospital-wide configuration stored in the settings table." />

      <div className="grid gap-4 lg:grid-cols-2">
        {Object.keys(labels).map((key) => (
          <Card key={key} title={labels[key]}>
            <div className="flex items-end gap-3">
              <Input className="flex-1" label="Value" type="number" min={0}
                value={values[key] ?? ""}
                onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))} />
              <Button onClick={() => save(key)}>Save</Button>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {key === "reminderLeadMinutes"
                ? "The hourly reminder sweep uses this lead time for day-before notifications and optional emails."
                : "Patients reaching this no-show count are flagged on reception and doctor queue views."}
            </p>
          </Card>
        ))}

        <Card title="Runtime configuration" subtitle="From backend/.env — restart the API after changes.">
          <ul className="space-y-1 text-xs text-gray-600">
            <li>REST base: <code>/api</code> · realtime channel: Socket.IO at <code>/socket.io</code></li>
            <li>JWT expiry: set via <code>JWT_EXPIRES_IN</code> (default 7 days)</li>
            <li>Email reminders: enabled by filling <code>SMTP_*</code> values; in-app reminders always run</li>
            <li>Database sync: TypeORM <code>synchronize</code> keeps the schema aligned in development</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
