import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { Input, Textarea } from "../../components/ui/Input";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import appointmentService from "../../services/appointmentService";
import consultationService from "../../services/consultationService";
import queueService from "../../services/queueService";
import doctorService from "../../services/doctorService";
import { formatDate, formatTime, todayLocal, addDaysLocal } from "../../utils/date";
import { errorMessage } from "../../utils/format";

const emptyMedicine = { medicineName: "", dosage: "", frequency: "", durationDays: "", instructions: "" };

export default function ConsultationWorkspace() {
  const { appointmentId } = useParams();
  const toast = useToast();

  // All hooks are declared before any conditional return so their order is
  // identical on every render (this was the blank-page bug).
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bundle, setBundle] = useState(null);
  const [consultation, setConsultation] = useState(null);
  const [prescription, setPrescription] = useState(null);
  const [medicines, setMedicines] = useState([{ ...emptyMedicine }]);
  const [history, setHistory] = useState([]);
  const [followUpSlots, setFollowUpSlots] = useState([]);
  const [followUp, setFollowUp] = useState({ appointmentDate: "", appointmentTime: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [consultationForm, setConsultationForm] = useState({
    symptoms: "", observations: "", diagnosis: "", summary: "",
  });

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await appointmentService.getConsultationBundle(appointmentId);
      setBundle(data);
      setConsultation(data.consultation || null);
      setPrescription(data.prescription || null);
      setMedicines(data.prescription?.medicines?.length
        ? data.prescription.medicines.map((m) => ({ ...m }))
        : [{ ...emptyMedicine }]);
      const profile = await doctorService.myProfile();
      const patientId = data.appointment?.patient?.id;
      setHistory(patientId
        ? await doctorService.patientHistory(profile.doctor.id, patientId)
        : []);
    } catch (err) {
      setError(errorMessage(err, "Could not open this consultation."));
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (consultation) {
      setConsultationForm({
        symptoms: consultation.symptoms || "",
        observations: consultation.observations || "",
        diagnosis: consultation.diagnosis || "",
        summary: consultation.summary || "",
      });
    }
  }, [consultation]);

  useEffect(() => {
    const doctorId = bundle?.appointment?.doctor?.id;
    if (!followUp.appointmentDate || !doctorId) { setFollowUpSlots([]); return; }
    doctorService.availableSlots(doctorId, followUp.appointmentDate)
      .then(setFollowUpSlots)
      .catch(() => setFollowUpSlots([]));
  }, [followUp.appointmentDate, bundle]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const appointment = bundle?.appointment || {};

  const saveConsultation = async (complete = false) => {
    setBusy(true);
    try {
      if (consultation?.id) {
        await consultationService.updateConsultation(consultation.id, consultationForm);
      } else {
        await appointmentService.createConsultation(appointment.id, consultationForm);
      }
      toast.success("Consultation record saved.");
      if (complete) await completeVisit();
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save the consultation."));
    } finally {
      setBusy(false);
    }
  };

  const savePrescription = async () => {
    if (!consultation?.id) return toast.error("Save the consultation record first.");
    setBusy(true);
    try {
      const payload = {
        consultationId: consultation.id,
        notes: prescription?.notes || "",
        medicines: medicines
          .filter((m) => String(m.medicineName || "").trim())
          .map((m, index) => ({
            medicineName: m.medicineName,
            dosage: m.dosage || undefined,
            frequency: m.frequency || undefined,
            durationDays: m.durationDays ? Number(m.durationDays) : undefined,
            instructions: m.instructions || undefined,
            position: index,
          })),
      };
      if (!payload.medicines.length) throw new Error("Add at least one medicine name.");
      const data = await appointmentService.savePrescriptionForAppointment(appointment.id, payload);
      setPrescription(data.prescription);
      toast.success("Prescription saved.");
    } catch (err) {
      toast.error(err.message || errorMessage(err, "Prescription save failed."));
    } finally {
      setBusy(false);
    }
  };

  const completeVisit = async () => {
    try {
      const board = await queueService.forDoctor(appointment.doctor?.id);
      const entry = (board.queue || []).find((e) => e.appointment?.id === appointment.id) || null;
      if (!entry) return toast.error("No live queue entry for this visit.");
      await queueService.completePatient(entry.id);
      toast.success("Visit completed.");
    } catch (err) {
      toast.error(errorMessage(err, "Completion failed — record the consultation first."));
    }
  };

  const scheduleFollowUp = async () => {
    setBusy(true);
    try {
      await appointmentService.createFollowUp(appointment.id, {
        appointmentDate: followUp.appointmentDate,
        appointmentTime: followUp.appointmentTime,
        reason: followUp.reason || "Follow-up visit",
      });
      toast.success("Follow-up scheduled.");
      setFollowUp({ appointmentDate: "", appointmentTime: "", reason: "" });
    } catch (err) {
      toast.error(errorMessage(err, "Follow-up scheduling failed."));
    } finally {
      setBusy(false);
    }
  };

  const declineFollowUp = async () => {
    setBusy(true);
    try {
      await appointmentService.createFollowUp(appointment.id, { decline: true, reason: "Not required" });
      toast.success("Follow-up recorded as declined.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not record the decline."));
    } finally {
      setBusy(false);
    }
  };

  const setField = (key) => (event) => setConsultationForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setMedicine = (index, key) => (event) => setMedicines((prev) =>
    prev.map((row, i) => (i === index ? { ...row, [key]: event.target.value } : row)));

  return (
    <div>
      <PageHeader title="Consultation workspace"
        subtitle={`Visit on ${formatDate(appointment.appointmentDate)} at ${formatTime(appointment.appointmentTime)}`}
        actions={<Link to="/doctor/queue"><Button size="sm" variant="secondary">Back to queue</Button></Link>} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Consultation record"
          subtitle="Symptoms, observations, diagnosis, and visit summary are authored by you.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Textarea label="Symptoms" value={consultationForm.symptoms} onChange={setField("symptoms")} />
            <Textarea label="Observations" value={consultationForm.observations} onChange={setField("observations")} />
            <Textarea label="Diagnosis" value={consultationForm.diagnosis} onChange={setField("diagnosis")} />
            <Textarea label="Visit summary" value={consultationForm.summary} onChange={setField("summary")} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button loading={busy} onClick={() => saveConsultation(false)}>Save record</Button>
            <Button variant="success" loading={busy} onClick={() => saveConsultation(true)}>Save &amp; complete visit</Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Patient">
            <p className="text-sm font-semibold text-gray-900">
              {appointment.patient?.name || appointment.patient?.user?.name || "Patient"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {appointment.patient?.dateOfBirth ? `DOB ${formatDate(appointment.patient.dateOfBirth)} · ` : ""}
              {appointment.patient?.gender || "—"}
            </p>
            {appointment.patient?.medicalHistory && (
              <p className="mt-2 text-xs text-gray-600">{appointment.patient.medicalHistory}</p>
            )}
            {appointment.reason && (
              <p className="mt-2 text-xs text-gray-500">Stated reason: {appointment.reason}</p>
            )}
          </Card>

          <Card title="Schedule follow-up">
            <div className="space-y-3">
              <Input label="Follow-up date" type="date" min={todayLocal()} max={addDaysLocal(60)}
                value={followUp.appointmentDate}
                onChange={(e) => setFollowUp((p) => ({ ...p, appointmentDate: e.target.value, appointmentTime: "" }))} />
              <div className="flex flex-wrap gap-2">
                {followUpSlots.map((slot) => (
                  <button key={slot} onClick={() => setFollowUp((p) => ({ ...p, appointmentTime: slot }))}
                    className={`rounded-lg border px-3 py-1 text-xs font-semibold ${followUp.appointmentTime === slot ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 text-gray-600"}`}>
                    {slot}
                  </button>
                ))}
                {followUp.appointmentDate && followUpSlots.length === 0 && (
                  <p className="text-xs text-gray-400">No free slots on that date.</p>
                )}
              </div>
              <Input label="Reason" value={followUp.reason}
                onChange={(e) => setFollowUp((p) => ({ ...p, reason: e.target.value }))} />
              <div className="flex gap-2">
                <Button size="sm" loading={busy}
                  disabled={!followUp.appointmentDate || !followUp.appointmentTime}
                  onClick={scheduleFollowUp}>Schedule</Button>
                <Button size="sm" variant="ghost" onClick={declineFollowUp}>Mark not needed</Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-4" title="Prescription"
        subtitle="Enter every medicine yourself — MediQueue never suggests medication."
        actions={prescription ? (
          <Link to={`/prescriptions/${prescription.id}/print`}>
            <Button size="sm" variant="secondary">Print</Button>
          </Link>
        ) : null}>
        {!consultation && (
          <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
            Save the consultation record before issuing prescriptions.
          </p>
        )}
        <div className="space-y-3">
          {medicines.map((medicine, index) => (
            <div key={index} className="grid gap-3 rounded-lg border border-gray-200 p-3 sm:grid-cols-5">
              <Input label="Medicine" value={medicine.medicineName} onChange={setMedicine(index, "medicineName")} />
              <Input label="Dosage" value={medicine.dosage} onChange={setMedicine(index, "dosage")} />
              <Input label="Frequency" value={medicine.frequency} onChange={setMedicine(index, "frequency")} />
              <Input label="Duration (days)" type="number" min={1} value={medicine.durationDays} onChange={setMedicine(index, "durationDays")} />
              <Input label="Instructions" value={medicine.instructions} onChange={setMedicine(index, "instructions")} />
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary"
            onClick={() => setMedicines((prev) => [...prev, { ...emptyMedicine }])}>Add medicine</Button>
          <Button size="sm" variant="danger" disabled={medicines.length <= 1}
            onClick={() => setMedicines((prev) => prev.slice(0, -1))}>Remove last</Button>
          <Button size="sm" loading={busy} disabled={!consultation} onClick={savePrescription}>
            Save prescription
          </Button>
        </div>
      </Card>

      <Card className="mt-4" title="Shared visit history with this patient">
        {history.length === 0 ? <EmptyState title="No prior visits together" /> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {history.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-semibold text-gray-800">
                    {formatDate(row.appointmentDate)} · {formatTime(row.appointmentTime)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {row.diagnosis || row.reason || "No diagnosis recorded"} · {row.prescriptionCount} medicine(s)
                  </p>
                </div>
                <span className="text-xs text-gray-500">
                  {row.status}{row.followUpOfId ? " · follow-up" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
