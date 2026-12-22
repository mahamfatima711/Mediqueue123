import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";

export default function Unauthorized() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-100 px-4 text-center">
      <p className="text-5xl font-black text-gray-800">403</p>
      <p className="text-sm text-gray-600">Your role does not have access to that area.</p>
      <Link to="/"><Button size="sm">Go to my dashboard</Button></Link>
    </div>
  );
}
