import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import patientService from "../../services/patientService";
import prescriptionService from "../../services/prescriptionService";
import { formatDate } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function MyPrescriptions() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [profileId, setProfileId] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const profile = await patientService.myProfile();
      setProfileId(profile.patient.id);
      setPrescriptions(await prescriptionService.listForPatient(profile.patient.id));
    } catch (err) {
      setError(errorMessage(err, "Could not load prescriptions."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="My prescriptions" subtitle="Medicines, dosage, frequency, duration, and instructions issued by your doctors."
        actions={profileId ? <Button size="sm" variant="secondary" onClick={() => navigate("/")}>Back to dashboard</Button> : null} />

      {prescriptions.length === 0 && <EmptyState title="No prescriptions yet" hint="Prescriptions appear after a doctor completes your consultation." />}

      <div className="space-y-4">
        {prescriptions.map((prescription) => (
          <Card key={prescription.id}
            title={`Dr. ${prescription.doctor?.user?.name} · ${formatDate(prescription.createdAt)}`}
            subtitle={prescription.notes ? `Notes: ${prescription.notes}` : "Issued from your consultation record"}
            actions={<Link to={`/prescriptions/${prescription.id}/print`}><Button size="sm" variant="secondary">Print</Button></Link>}>
            <ul className="space-y-2">
              {(prescription.medicines || []).map((medicine) => (
                <li key={medicine.id} className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                  <p className="text-sm font-semibold text-gray-800">{medicine.medicineName}</p>
                  <p className="mt-0.5 text-xs text-gray-600">
                    Dosage: {medicine.dosage || "—"} · Frequency: {medicine.frequency || "—"} · Duration: {medicine.durationDays ? `${medicine.durationDays} days` : "—"}
                  </p>
                  {medicine.instructions && <p className="mt-0.5 text-xs text-gray-500">Instructions: {medicine.instructions}</p>}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
