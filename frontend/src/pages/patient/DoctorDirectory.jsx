import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Star } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { SearchBar } from "../../components/ui/Table";
import { Select } from "../../components/ui/Input";
import { EmptyState, ErrorState, PageHeader, Spinner } from "../../components/ui/States";
import doctorService from "../../services/doctorService";
import departmentService from "../../services/departmentService";
import { money, errorMessage } from "../../utils/format";

export default function DoctorDirectory() {
  const [params] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState(params.get("department") || "");
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [docs, depts] = await Promise.all([
        doctorService.listDoctors(departmentId ? { department: departmentId } : {}),
        departmentService.listDepartments(),
      ]);
      setDoctors(docs || []);
      setDepartments(depts || []);
    } catch (err) {
      setError(errorMessage(err, "Could not load doctors."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [departmentId]);

  const filtered = doctors.filter((d) => {
    const needle = search.toLowerCase();
    const name = (d.user?.name || "").toLowerCase();
    const dept = (d.department?.name || "").toLowerCase();
    return name.includes(needle) || dept.includes(needle);
  });

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title="Find doctors" subtitle="Browse by department, experience, rating, and consultation fee." />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="min-w-[220px] flex-1"><SearchBar value={search} onChange={setSearch} placeholder="Search doctor or department…" /></div>
        <Select className="sm:w-56" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}
          placeholder="All departments"
          options={departments.map((d) => ({ value: String(d.id), label: d.name }))} />
      </div>

      {filtered.length === 0 && <EmptyState title="No doctors match" hint="Try another department or clear the search." />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((doctor) => (
          <Card key={doctor.id} className="flex h-full flex-col">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-800 text-sm font-bold text-white">
                {(doctor.user?.name || "?").charAt(0)}
              </span>
              <div>
                <p className="text-sm font-bold text-gray-900">Dr. {doctor.user?.name}</p>
                <p className="text-xs text-gray-500">{doctor.department?.name || "General Medicine"}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-gray-600">
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5">{doctor.experienceYears || 0} yrs exp</span>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5">{money(doctor.consultationFee)} fee</span>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5">{doctor.consultationDurationMinutes || 30} min visit</span>
            </div>
            {doctor.bio && <p className="mt-3 line-clamp-3 text-xs text-gray-500">{doctor.bio}</p>}
            <div className="mt-3 flex items-center gap-1 text-xs text-gray-600">
              <Star size={14} className="text-amber-500" />
              {doctor.rating?.count ? `${doctor.rating.average} (${doctor.rating.count})` : "No ratings yet"}
            </div>
            <div className="mt-auto pt-4">
              <a href={`/patient/book?doctorId=${doctor.id}`}>
                <Button className="w-full" size="sm">Book appointment</Button>
              </a>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
