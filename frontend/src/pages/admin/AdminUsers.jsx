import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Table, SearchBar, Pagination } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Modal } from "../../components/ui/Modal";
import { Input, Select } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import adminService from "../../services/adminService";
import { formatStamp } from "../../utils/date";
import { errorMessage } from "../../utils/format";

const roleTones = { patient: "gray", doctor: "purple", receptionist: "blue", admin: "green" };

export default function AdminUsers() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [creatingReception, setCreatingReception] = useState(false);
  const [resetFor, setResetFor] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const limit = 10;

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const data = await adminService.listUsers({ page, limit, search: search || undefined, role: role || undefined });
      setRows(data.users || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(errorMessage(err, "Could not load users."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, role]);

  const toggle = async (user) => {
    try {
      const result = await adminService.toggleUser(user.id);
      toast.success(result.message);
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Status change failed."));
    }
  };

  const changeRole = async (user, nextRole) => {
    if (!nextRole || nextRole === user.role) return;
    try {
      await adminService.changeRole(user.id, nextRole);
      toast.success("Role updated.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Role change failed."));
    }
  };

  const createReceptionist = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await adminService.createReceptionist(form);
      setCreatingReception(false);
      setForm({ name: "", email: "", password: "", phone: "" });
      toast.success("Receptionist account created.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Creation failed."));
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async () => {
    if (newPassword.length < 6) return toast.error("New password must be at least 6 characters.");
    setBusy(true);
    try {
      const result = await adminService.resetPassword(resetFor.id, newPassword);
      setResetFor(null); setNewPassword("");
      toast.success(result.message || "Password reset.");
    } catch (err) {
      toast.error(errorMessage(err, "Password reset failed."));
    } finally {
      setBusy(false);
    }
  };

  if (loading && rows.length === 0 && !error) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="User accounts" subtitle="Roles, activation state, and front-desk account creation."
        actions={<Button size="sm" onClick={() => setCreatingReception(true)}>Create receptionist</Button>} />

      <Card padded={false} actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-52"><SearchBar value={search} onChange={setSearch} placeholder="Search name or email…" /></div>
          <select value={role} onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="">All roles</option>
            {["patient", "doctor", "receptionist", "admin"].map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      }>
        <Table
          loading={loading}
          rows={rows}
          columns={[
            { key: "name", label: "User", render: (row) => (
              <div>
                <p className="font-semibold text-gray-800">{row.name}</p>
                <p className="text-xs text-gray-500">{row.email}</p>
              </div>
            ) },
            { key: "role", label: "Role", render: (row) => (
              <div className="flex items-center gap-2">
                <Badge tone={roleTones[row.role] || "gray"}>{row.role}</Badge>
                <select defaultValue={row.role} onChange={(e) => changeRole(row, e.target.value)}
                  className="rounded border border-gray-200 px-1 py-0.5 text-[11px]">
                  {["patient", "doctor", "receptionist", "admin"].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            ) },
            { key: "phone", label: "Phone", render: (row) => row.phone || "—" },
            { key: "active", label: "Status", render: (row) => (
              <Badge tone={row.isActive ? "green" : "red"}>{row.isActive ? "Active" : "Deactivated"}</Badge>
            ) },
            { key: "created", label: "Created", render: (row) => formatStamp(row.createdAt) },
            { key: "actions", label: "", align: "right", render: (row) => (
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={() => { setResetFor(row); setNewPassword(""); }}>Reset password</Button>
                <Button size="sm" variant={row.isActive ? "danger" : "success"} onClick={() => toggle(row)}>
                  {row.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
            ) },
          ]}
          footer={<Pagination page={page} limit={limit} total={total} onPage={setPage} />}
        />
      </Card>

      <Modal open={creatingReception} title="Create receptionist account" onClose={() => setCreatingReception(false)}>
        <form onSubmit={createReceptionist} className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name *" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <Input label="Email *" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          <Input label="Temporary password *" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setCreatingReception(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Create account</Button>
          </div>
        </form>
      </Modal>
      <Modal open={!!resetFor} title="Reset account password" onClose={() => setResetFor(null)}>
        {resetFor && (
          <div className="space-y-4">
            <p className="text-xs text-gray-500">
              Sets a new password for <strong>{resetFor.email}</strong> and reactivates the account. Share it with the user directly — MediQueue never displays stored passwords.
            </p>
            <Input label="New password (min 6 characters)" type="text" value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setResetFor(null)}>Cancel</Button>
              <Button loading={busy} onClick={submitReset}>Reset password</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
