import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { Activity } from "lucide-react";
import Button from "../../components/ui/Button";
import { Input, Select } from "../../components/ui/Input";
import { register } from "../../features/auth/authSlice";
import { roleDashboard, GENDERS } from "../../utils/constants";
import patientService from "../../services/patientService";

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", email: "", password: "", phone: "",
    gender: "", dateOfBirth: "", address: "", emergencyContact: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (event) => setForm((p) => ({ ...p, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.name.trim().length < 2) return setError("Full name must be at least 2 characters.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Enter a valid email address.");
    if (form.password.length < 6) return setError("Password must be at least 6 characters.");
    setBusy(true);
    const result = await dispatch(register({
      name: form.name, email: form.email, password: form.password, phone: form.phone || undefined,
    }));
    if (!register.fulfilled.match(result)) {
      setBusy(false);
      return setError(result.payload || "Registration failed.");
    }
    try {
      await patientService.updateMyProfile({
        gender: form.gender || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        address: form.address || undefined,
        emergencyContact: form.emergencyContact || undefined,
      });
    } catch { /* profile enrichment is optional at signup */ }
    setBusy(false);
    navigate(roleDashboard("patient"), { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center justify-center gap-2 text-gray-800">
          <Activity size={26} />
          <p className="text-lg font-bold">MediQueue</p>
        </div>

        <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-gray-900">Create your patient account</h2>
          <p className="mt-1 text-xs text-gray-500">Clinical details can also be completed later from your profile.</p>

          {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input label="Full name *" value={form.name} onChange={set("name")} />
            <Input label="Email *" type="email" value={form.email} onChange={set("email")} />
            <Input label="Password *" type="password" value={form.password} onChange={set("password")} />
            <Input label="Phone" value={form.phone} onChange={set("phone")} />
            <Select label="Gender" value={form.gender} onChange={set("gender")} placeholder="Select"
              options={GENDERS.map((g) => ({ value: g, label: g }))} />
            <Input label="Date of birth" type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} />
            <Input label="Emergency contact" value={form.emergencyContact} onChange={set("emergencyContact")} className="sm:col-span-2" />
            <Input label="Address" value={form.address} onChange={set("address")} className="sm:col-span-2" />
          </div>

          <Button className="mt-6 w-full" size="lg" loading={busy} type="submit">Create account</Button>

          <p className="mt-4 text-center text-xs text-gray-500">
            Already registered? <Link to="/login" className="font-semibold text-gray-800 underline">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
