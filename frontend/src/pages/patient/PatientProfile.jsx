import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { PageHeader, Spinner, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import patientService from "../../services/patientService";
import authService from "../../services/authService";
import { accountUpdated } from "../../features/auth/authSlice";
import { BLOOD_GROUPS, GENDERS } from "../../utils/constants";
import { errorMessage } from "../../utils/format";

export default function PatientProfile() {
  const dispatch = useDispatch();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    name: "", phone: "", gender: "", bloodGroup: "", dateOfBirth: "",
    address: "", emergencyContact: "", medicalHistory: "",
  });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const data = await patientService.myProfile();
      const p = data.patient;
      setForm({
        name: p.user?.name || "", phone: p.user?.phone || "",
        gender: p.gender || "", bloodGroup: p.bloodGroup || "",
        dateOfBirth: (p.dateOfBirth || "").slice(0, 10),
        address: p.address || "", emergencyContact: p.emergencyContact || "",
        medicalHistory: p.medicalHistory || "",
      });
    } catch (err) {
      setError(errorMessage(err, "Could not load your profile."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const saveProfile = async (event) => {
    event.preventDefault();
    try {
      await patientService.updateMyProfile(form);
      await authService.updateAccount({ name: form.name, phone: form.phone });
      dispatch(accountUpdated({ name: form.name, phone: form.phone }));
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(errorMessage(err, "Profile update failed."));
    }
  };

  const savePassword = async (event) => {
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
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="My profile" subtitle="Personal, contact, emergency, and basic medical details." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Profile details">
          <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" value={form.name} onChange={set("name")} />
            <Input label="Phone" value={form.phone} onChange={set("phone")} />
            <Select label="Gender" value={form.gender} onChange={set("gender")} placeholder="Select"
              options={GENDERS.map((g) => ({ value: g, label: g }))} />
            <Select label="Blood group" value={form.bloodGroup} onChange={set("bloodGroup")} placeholder="Select"
              options={BLOOD_GROUPS.map((b) => ({ value: b, label: b }))} />
            <Input label="Date of birth" type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} />
            <Input label="Emergency contact" value={form.emergencyContact} onChange={set("emergencyContact")} />
            <Textarea label="Address" value={form.address} onChange={set("address")} className="sm:col-span-2" />
            <Textarea label="Medical history (basic)" value={form.medicalHistory} onChange={set("medicalHistory")} className="sm:col-span-2" />
            <div className="sm:col-span-2">
              <Button type="submit">Save profile</Button>
            </div>
          </form>
        </Card>

        <Card title="Change password">
          <form onSubmit={savePassword} className="space-y-4">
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
