import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import doctorService from "../../services/doctorService";
import departmentService from "../../services/departmentService";
import authService from "../../services/authService";
import { accountUpdated } from "../../features/auth/authSlice";
import { errorMessage } from "../../utils/format";

export default function DoctorProfile() {
  const dispatch = useDispatch();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    name: "", phone: "", bio: "", licenseNumber: "", experienceYears: "",
    consultationFee: "", consultationDurationMinutes: "", maxPatientsPerDay: "",
    departmentId: "", availableFrom: "", availableTo: "", isAvailable: true,
  });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });

  const load = async () => {
    setLoading(true);
    try {
      const profile = await doctorService.myProfile();
      const doctor = profile.doctor;
      setForm({
        name: doctor.user?.name || "", phone: doctor.user?.phone || "",
        bio: doctor.bio || "", licenseNumber: doctor.licenseNumber || "",
        experienceYears: doctor.experienceYears ?? "", consultationFee: doctor.consultationFee ?? "",
        consultationDurationMinutes: doctor.consultationDurationMinutes ?? "",
        maxPatientsPerDay: doctor.maxPatientsPerDay ?? "",
        departmentId: doctor.department?.id ? String(doctor.department.id) : "",
        availableFrom: String(doctor.availableFrom || "").slice(0, 5),
        availableTo: String(doctor.availableTo || "").slice(0, 5),
        isAvailable: doctor.isAvailable !== false,
      });
      setDepartments(await departmentService.listDepartments());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const set = (key) => (event) => setForm((prev) => ({
    ...prev,
    [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value,
  }));

  const submit = async (event) => {
    event.preventDefault();
    try {
      await doctorService.updateMyProfile({
        ...form,
        experienceYears: form.experienceYears === "" ? undefined : Number(form.experienceYears),
        consultationFee: form.consultationFee === "" ? undefined : Number(form.consultationFee),
        consultationDurationMinutes: form.consultationDurationMinutes === "" ? undefined : Number(form.consultationDurationMinutes),
        maxPatientsPerDay: form.maxPatientsPerDay === "" ? undefined : Number(form.maxPatientsPerDay),
        departmentId: form.departmentId || undefined,
        availableFrom: form.availableFrom || undefined,
        availableTo: form.availableTo || undefined,
      });
      await authService.updateAccount({ name: form.name, phone: form.phone });
      dispatch(accountUpdated({ name: form.name, phone: form.phone }));
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(errorMessage(err, "Profile update failed."));
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwords.newPassword.length < 6) return toast.error("New password must be at least 6 characters.");
    try {
      await authService.changePassword(passwords);
      setPasswords({ currentPassword: "", newPassword: "" });
      toast.success("Password changed.");
    } catch (err) {
      toast.error(errorMessage(err, "Password change failed."));
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="My profile" subtitle="Professional details, consultation cadence, capacity, and department." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Professional profile">
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" value={form.name} onChange={set("name")} />
            <Input label="Phone" value={form.phone} onChange={set("phone")} />
            <Input label="License number" value={form.licenseNumber} onChange={set("licenseNumber")} />
            <Select label="Department" value={form.departmentId} onChange={set("departmentId")} placeholder="Unassigned"
              options={departments.map((d) => ({ value: String(d.id), label: d.name }))} />
            <Input label="Experience (years)" type="number" min={0} value={form.experienceYears} onChange={set("experienceYears")} />
            <Input label="Consultation fee" type="number" min={0} step="0.01" value={form.consultationFee} onChange={set("consultationFee")} />
            <Input label="Consultation duration (minutes)" type="number" min={5} value={form.consultationDurationMinutes} onChange={set("consultationDurationMinutes")} />
            <Input label="Max patients per day" type="number" min={1} value={form.maxPatientsPerDay} onChange={set("maxPatientsPerDay")} />
            <Input label="Fallback availability from" type="time" value={form.availableFrom} onChange={set("availableFrom")} />
            <Input label="Fallback availability to" type="time" value={form.availableTo} onChange={set("availableTo")} />
            <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
              <input type="checkbox" checked={form.isAvailable} onChange={set("isAvailable")} className="h-4 w-4 rounded border-gray-300" />
              Accepting new appointments
            </label>
            <Textarea className="sm:col-span-2" label="Bio" value={form.bio} onChange={set("bio")} />
            <div className="sm:col-span-2"><Button type="submit">Save profile</Button></div>
          </form>
        </Card>

        <Card title="Change password">
          <form onSubmit={changePassword} className="space-y-4">
            <Input label="Current password" type="password" value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))} />
            <Input label="New password" type="password" value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))} />
            <Button type="submit" variant="secondary">Update password</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
