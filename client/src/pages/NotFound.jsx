import { ArrowLeft, MapPinOff } from "lucide-react";
import { Link } from "react-router-dom";
import EmptyState from "../components/ui/EmptyState.jsx";

export default function NotFound() {
  return <div className="container page-shell">
    <EmptyState icon={MapPinOff} title="That page is missing" description="The address may have changed. You can start again from the home page.">
      <Link to="/" className="button button-primary"><ArrowLeft size={17} /> Back home</Link>
    </EmptyState>
  </div>;
}
