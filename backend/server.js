
// MediQueue Express API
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

// Routes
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
const isVercel = process.env.VERCEL === "1";

// Database initialization: share one promise across requests.
const databaseReady = AppDataSource.isInitialized
  ? Promise.resolve()
  : AppDataSource.initialize();

// Ensure the database is ready before processing API requests.
app.use(async (req, res, next) => {
  try {
    await databaseReady;
    next();
  } catch (error) {
    console.error("Database connection failed:", error.message);
    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "MediQueue API is running.",
  });
});

// API routes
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

// Error handling
app.use(notFound);
app.use(errorHandler);

// IMPORTANT: Export the Express app for Vercel.
module.exports = app;

// Local development: start HTTP and Socket.IO servers.
if (!isVercel) {
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
    },
  });

  socketService.setIo(io);

  // Socket authentication
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth &&
        socket.handshake.auth.token;

      if (!token) {
        return next(new Error("unauthorized"));
      }

      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`role:${socket.user.role}`);
    socket.join(`user:${socket.user.id}`);

    socket.on("queue:subscribe", (room) => {
      if (
        typeof room === "string" &&
        /^(doctor|department):[\w-]+$/.test(room)
      ) {
        socket.join(`queue:${room}`);
      }
    });

    socket.on("queue:unsubscribe", (room) => {
      if (typeof room === "string") {
        socket.leave(`queue:${room}`);
      }
    });
  });

  // Start local server after database connection.
  databaseReady
    .then(() => {
      console.log("TypeORM connected to PostgreSQL; schema synchronized");

      server.listen(PORT, () => {
        console.log(`MediQueue API → http://localhost:${PORT}/api/health`);
        console.log("Socket.IO realtime queue channel active");

        setTimeout(() => {
          runReminderSweep().catch((error) =>
            console.error("Reminder sweep failed:", error.message)
          );
        }, 10000);

        setInterval(() => {
          runReminderSweep().catch((error) =>
            console.error("Reminder sweep failed:", error.message)
          );
        }, 60 * 60 * 1000);
      });
    })
    .catch((error) => {
      console.error("Database connection failed:", error.message);
      process.exit(1);
    });
}
