import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import PortalLayout from "./layouts/PortalLayout";
import { GuestRoute, ProtectedRoute } from "./routes/ProtectedRoute";

const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));

const PatientDashboard = lazy(() => import("./pages/patient/PatientDashboard"));
const PatientProfile = lazy(() => import("./pages/patient/PatientProfile"));
const DoctorDirectory = lazy(() => import("./pages/patient/DoctorDirectory"));
const BookAppointment = lazy(() => import("./pages/patient/BookAppointment"));
const AppointmentHistory = lazy(() => import("./pages/patient/AppointmentHistory"));
const MyQueue = lazy(() => import("./pages/patient/MyQueue"));
const MyPrescriptions = lazy(() => import("./pages/patient/MyPrescriptions"));

const DoctorDashboard = lazy(() => import("./pages/doctor/DoctorDashboard"));
const DoctorQueue = lazy(() => import("./pages/doctor/DoctorQueue"));
const DoctorAppointments = lazy(() => import("./pages/doctor/DoctorAppointments"));
const ConsultationWorkspace = lazy(() => import("./pages/doctor/ConsultationWorkspace"));
const DoctorReferrals = lazy(() => import("./pages/doctor/DoctorReferrals"));
const DoctorSchedule = lazy(() => import("./pages/doctor/DoctorSchedule"));
const DoctorProfile = lazy(() => import("./pages/doctor/DoctorProfile"));

const ReceptionDashboard = lazy(() => import("./pages/reception/ReceptionDashboard"));
const WalkInRegister = lazy(() => import("./pages/reception/WalkInRegister"));
const ReceptionPatients = lazy(() => import("./pages/reception/ReceptionPatients"));
const ReceptionAppointments = lazy(() => import("./pages/reception/ReceptionAppointments"));
const QueueDisplay = lazy(() => import("./pages/reception/QueueDisplay"));

const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminDepartments = lazy(() => import("./pages/admin/AdminDepartments"));
const AdminDoctors = lazy(() => import("./pages/admin/AdminDoctors"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminSchedules = lazy(() => import("./pages/admin/AdminSchedules"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminFeedback = lazy(() => import("./pages/admin/AdminFeedback"));
const AdminAudit = lazy(() => import("./pages/admin/AdminAudit"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

const PrescriptionPrint = lazy(() => import("./pages/shared/PrescriptionPrint"));
const Unauthorized = lazy(() => import("./pages/shared/Unauthorized"));

import { Spinner } from "./components/ui/States";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { roleDashboard } from "./utils/constants";

const Home = () => {
  const { user, loading } = useSelector((state) => state.auth);
  if (loading) return <Spinner label="Restoring your session…" />;
  return <Navigate to={user ? roleDashboard(user.role) : "/login"} replace />;
};

export default function App() {
  return (
    <ErrorBoundary>
    <Suspense fallback={<Spinner label="Loading MediQueue…" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

        <Route path="/patient" element={<ProtectedRoute allowedRoles={["patient"]}><PortalLayout role="patient" /></ProtectedRoute>}>
          <Route index element={<Navigate to="/patient/dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="doctors" element={<DoctorDirectory />} />
          <Route path="book" element={<BookAppointment />} />
          <Route path="appointments" element={<AppointmentHistory />} />
          <Route path="queue" element={<MyQueue />} />
          <Route path="prescriptions" element={<MyPrescriptions />} />
        </Route>

        <Route path="/doctor" element={<ProtectedRoute allowedRoles={["doctor"]}><PortalLayout role="doctor" /></ProtectedRoute>}>
          <Route index element={<Navigate to="/doctor/dashboard" replace />} />
          <Route path="dashboard" element={<DoctorDashboard />} />
          <Route path="queue" element={<DoctorQueue />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="consultations/:appointmentId" element={<ConsultationWorkspace />} />
          <Route path="referrals" element={<DoctorReferrals />} />
          <Route path="schedule" element={<DoctorSchedule />} />
          <Route path="profile" element={<DoctorProfile />} />
        </Route>

        <Route path="/reception" element={<ProtectedRoute allowedRoles={["receptionist"]}><PortalLayout role="receptionist" /></ProtectedRoute>}>
          <Route index element={<Navigate to="/reception/dashboard" replace />} />
          <Route path="dashboard" element={<ReceptionDashboard />} />
          <Route path="walk-in" element={<WalkInRegister />} />
          <Route path="patients" element={<ReceptionPatients />} />
          <Route path="appointments" element={<ReceptionAppointments />} />
          <Route path="display" element={<QueueDisplay />} />
        </Route>

        <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><PortalLayout role="admin" /></ProtectedRoute>}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="departments" element={<AdminDepartments />} />
          <Route path="doctors" element={<AdminDoctors />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="schedules" element={<AdminSchedules />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="audit" element={<AdminAudit />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="/prescriptions/:id/print" element={<ProtectedRoute allowedRoles={["patient", "doctor", "receptionist", "admin"]}><PrescriptionPrint /></ProtectedRoute>} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}
