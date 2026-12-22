import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { Activity } from "lucide-react";
import Button from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { login } from "../../features/auth/authSlice";
import { roleDashboard } from "../../utils/constants";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.email || !form.password) return setError("Email and password are required.");
    setBusy(true);
    const result = await dispatch(login(form));
    setBusy(false);
    if (login.fulfilled.match(result)) {
      navigate(roleDashboard(result.payload.user.role), { replace: true });
    } else {
      setError(result.payload || "Login failed.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-gray-800">
          <Activity size={26} />
          <div>
            <p className="text-lg font-bold">MediQueue</p>
            <p className="text-xs text-gray-500">Hospital Appointment & Patient Flow</p>
          </div>
        </div>

        <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-gray-900">Sign in</h2>
          <p className="mt-1 text-xs text-gray-500">Use your MediQueue account to reach your portal.</p>

          {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}

          <div className="mt-5 space-y-4">
            <Input label="Email" type="email" value={form.email} autoComplete="email"
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
            <Input label="Password" type="password" value={form.password} autoComplete="current-password"
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
          </div>

          <Button className="mt-6 w-full" size="lg" loading={busy} type="submit">Sign in</Button>

          <p className="mt-4 text-center text-xs text-gray-500">
            New patient? <Link to="/register" className="font-semibold text-gray-800 underline">Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
