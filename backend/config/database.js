// TypeORM data source. Every layer resolves repositories through this module.
// EntitySchema keeps the project plain JavaScript while remaining fully
// entity-driven: relations, constraints, and indexes are declared per schema.

require("reflect-metadata");
require("dotenv").config();
const { DataSource } = require("typeorm");

const { UserSchema } = require("../entities/userEntity");
const { PatientSchema } = require("../entities/patientEntity");
const { DoctorSchema } = require("../entities/doctorEntity");
const { ReceptionistSchema } = require("../entities/receptionistEntity");
const { DepartmentSchema } = require("../entities/departmentEntity");
const { ClinicSchema } = require("../entities/clinicEntity");
const { AppointmentSchema } = require("../entities/appointmentEntity");
const { DoctorScheduleSchema } = require("../entities/doctorScheduleEntity");
const { DoctorLeaveSchema } = require("../entities/doctorLeaveEntity");
const { ScheduleBlockSchema } = require("../entities/scheduleBlockEntity");
const { QueueSchema } = require("../entities/queueEntity");
const { QueueEntrySchema } = require("../entities/queueEntryEntity");
const { ConsultationSchema } = require("../entities/consultationEntity");
const { PrescriptionSchema } = require("../entities/prescriptionEntity");
const { PrescriptionMedicineSchema } = require("../entities/prescriptionMedicineEntity");
const { FollowUpSchema } = require("../entities/followUpEntity");
const { ReferralSchema } = require("../entities/referralEntity");
const { NotificationSchema } = require("../entities/notificationEntity");
const { FeedbackSchema } = require("../entities/feedbackEntity");
const { AuditLogSchema } = require("../entities/auditLogEntity");
const { SettingsSchema } = require("../entities/settingsEntity");


const AppDataSource = new DataSource({
  type: "postgres",

  ...(process.env.DATABASE_URL
    ? {
        url: process.env.DATABASE_URL,
        ssl: {
          rejectUnauthorized: false,
        },
      }
    : {
        host: process.env.DB_HOST || "localhost",
        port: parseInt(process.env.DB_PORT, 10) || 5432,
        username: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "mediqueue",
      }),

  synchronize: true,

  logging:
    process.env.NODE_ENV === "development" &&
    process.env.DB_LOG === "true",

  entities: [
    UserSchema,
    PatientSchema,
    DoctorSchema,
    ReceptionistSchema,
    DepartmentSchema,
    ClinicSchema,
    AppointmentSchema,
    DoctorScheduleSchema,
    DoctorLeaveSchema,
    ScheduleBlockSchema,
    QueueSchema,
    QueueEntrySchema,
    ConsultationSchema,
    PrescriptionSchema,
    PrescriptionMedicineSchema,
    FollowUpSchema,
    ReferralSchema,
    NotificationSchema,
    FeedbackSchema,
    AuditLogSchema,
    SettingsSchema,
  ],
});

module.exports = { AppDataSource };
