// Entry point: Express REST API + Socket.IO realtime queue channel.
// Startup: .env → middleware → routes → TypeORM connect → HTTP listen →
// socket wiring → hourly reminder sweep.
require("reflect-metadata");
require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { AppDataSource } = require("./config/database");
const socketService = require("./services/socketService");
const { runReminderSweep } = require("./services/reminderService");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const queueRoutes = require("./routes/queueRoutes");
const consultationRoutes = require("./routes/clinicalRoutes");
const prescriptionRoutes = require("./routes/prescriptionRoutes");
const followUpRoutes = require("./routes/followUpRoutes");
const referralRoutes = require("./routes/referralRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const reportRoutes = require("./routes/reportRoutes");
const receptionRoutes = require("./routes/receptionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (req, res) => res.json({ success: true, message: "MediQueue API is running." }));

app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/follow-ups", followUpRoutes);
app.use("/api/referrals", referralRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/reception", receptionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "http://localhost:3000", methods: ["GET", "POST"] },
});
socketService.setIo(io);

// Socket auth: same JWT as REST; clients join role/user rooms for targeted
// queue events, and may subscribe to doctor/department queue rooms.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error("unauthorized"));
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return next(new Error("unauthorized"));
  }
});

io.on("connection", (socket) => {
  socket.join(`role:${socket.user.role}`);
  socket.join(`user:${socket.user.id}`);
  socket.on("queue:subscribe", (room) => {
    if (typeof room === "string" && /^(doctor|department):[\w-]+$/.test(room)) socket.join(`queue:${room}`);
  });
  socket.on("queue:unsubscribe", (room) => {
    if (typeof room === "string") socket.leave(`queue:${room}`);
  });
});

AppDataSource.initialize()
  .then(() => {
    console.log("TypeORM connected to PostgreSQL; schema synchronized");
    server.listen(PORT, () => {
      console.log(`MediQueue API  → http://localhost:${PORT}/api/health`);
      console.log(`Socket.IO realtime queue channel active`);
      setTimeout(() => {
        runReminderSweep().catch((e) => console.error("Reminder sweep failed:", e.message));
      }, 10 * 1000);
      setInterval(() => {
        runReminderSweep().catch((e) => console.error("Reminder sweep failed:", e.message));
      }, 60 * 60 * 1000);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
    process.exit(1);
  });
