const departmentService = require("../services/departmentService");
const asyncHandler = require("../utils/asyncHandler");

exports.listDepartments = asyncHandler(async (req, res) => {
  res.json({ success: true, departments: await departmentService.listDepartments() });
});

exports.getDepartment = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await departmentService.getDepartment(req.params.id)) });
});
//spread operator to add the response with message success
//without :{sucess:true,department:{}}
//with :{success:true,id:5,name:""}(wait for the object,then spread its properties)
exports.departmentStats = asyncHandler(async (req, res) => {
  res.json({ success: true, stats: await departmentService.departmentStats(req.params.id) });
});

exports.createDepartment = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, message: "Department created.",
    department: await departmentService.createDepartment({ actor: req.user, ...req.body }) });
});

exports.updateDepartment = asyncHandler(async (req, res) => {
  res.json({ success: true, message: "Department updated.",
    department: await departmentService.updateDepartment({ actor: req.user, departmentId: req.params.id, ...req.body }) });
});

exports.deleteDepartment = asyncHandler(async (req, res) => {
  await departmentService.deleteDepartment({ actor: req.user, departmentId: req.params.id });
  res.json({ success: true, message: "Department deleted. Linked doctors were kept, unassigned." });
});

exports.listClinics = asyncHandler(async (req, res) => {
  res.json({ success: true, clinics: await departmentService.listClinics(req.params.id) });
});

exports.createClinic = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, message: "Clinic added.",
    clinic: await departmentService.createClinic({ actor: req.user, departmentId: req.params.id, ...req.body }) });
});
//req.user:contains authenticated user information
//..spread operator (used to combine object properties)
exports.updateClinic = asyncHandler(async (req, res) => {
  res.json({ success: true, message: "Clinic updated.",
    clinic: await departmentService.updateClinic({ actor: req.user, departmentId: req.params.id, clinicId: req.params.clinicId, ...req.body }) });
});

exports.deleteClinic = asyncHandler(async (req, res) => {
  await departmentService.deleteClinic({ actor: req.user, departmentId: req.params.id, clinicId: req.params.clinicId });
  res.json({ success: true, message: "Clinic removed." });
});
