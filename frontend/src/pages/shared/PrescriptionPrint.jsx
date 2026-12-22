import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import { Spinner, ErrorState } from "../../components/ui/States";
import prescriptionService from "../../services/prescriptionService";
import { formatDate } from "../../utils/date";
import { errorMessage } from "../../utils/format";

export default function PrescriptionPrint() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [prescription, setPrescription] = useState(null);

  useEffect(() => {
    prescriptionService.getPrescription(id)
      .then(setPrescription)
      .catch((err) => setError(errorMessage(err, "Could not load this prescription.")))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} />;

  const consultation = prescription.consultation || {};
  const appointment = consultation.appointment || {};

  return (
    <div className="min-h-screen bg-gray-100 py-8 print:bg-white">
      <div className="mx-auto max-w-2xl px-4">
        <div className="no-print mb-4 flex justify-end gap-2">
          <Button size="sm" variant="secondary" onClick={() => window.history.back()}>Back</Button>
          <Button size="sm" onClick={() => window.print()}>Print</Button>
        </div>

        <div className="print-page rounded-xl border border-gray-300 bg-white p-8">
          <header className="border-b-2 border-gray-800 pb-4">
            <p className="text-lg font-bold tracking-wide text-gray-900">MediQueue University Hospital</p>
            <p className="text-xs text-gray-500">Prescription record · issued by the treating doctor</p>
          </header>

          <section className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-700">
            <p><strong>Patient:</strong> {consultation.patient?.user?.name || "—"}</p>
            <p><strong>Doctor:</strong> Dr. {prescription.doctor?.user?.name || "—"}</p>
            <p><strong>Department:</strong> {prescription.doctor?.department?.name || "—"}</p>
            <p><strong>Visit date:</strong> {formatDate(appointment.appointmentDate)}</p>
            <p><strong>Issued:</strong> {formatDate(prescription.createdAt)}</p>
            <p><strong>Reference:</strong> RX-{String(prescription.id).padStart(5, "0")}</p>
          </section>

          {consultation.diagnosis && (
            <p className="mt-4 text-xs text-gray-700"><strong>Diagnosis:</strong> {consultation.diagnosis}</p>
          )}
          {prescription.notes && (
            <p className="mt-1 text-xs text-gray-700"><strong>Notes:</strong> {prescription.notes}</p>
          )}

          <table className="mt-6 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-gray-300 text-gray-600">
                <th className="py-2 pr-2 font-semibold">Medicine</th>
                <th className="py-2 pr-2 font-semibold">Dosage</th>
                <th className="py-2 pr-2 font-semibold">Frequency</th>
                <th className="py-2 pr-2 font-semibold">Duration</th>
                <th className="py-2 font-semibold">Instructions</th>
              </tr>
            </thead>
            <tbody>
              {(prescription.medicines || []).map((medicine) => (
                <tr key={medicine.id} className="border-b border-gray-100 align-top">
                  <td className="py-2 pr-2 font-semibold text-gray-900">{medicine.medicineName}</td>
                  <td className="py-2 pr-2">{medicine.dosage || "—"}</td>
                  <td className="py-2 pr-2">{medicine.frequency || "—"}</td>
                  <td className="py-2 pr-2">{medicine.durationDays ? `${medicine.durationDays} days` : "—"}</td>
                  <td className="py-2">{medicine.instructions || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <footer className="mt-10 flex justify-between text-[10px] text-gray-500">
            <span>Digitally recorded in MediQueue · print for your pharmacy</span>
            <span className="border-t border-gray-400 px-6 pt-1">Dr. {prescription.doctor?.user?.name}</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
