import { CorrectionDashboard } from "@/components/corrections/correction-dashboard";

export default function CorrectionsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 text-xl font-semibold text-gray-900">Corrections de donnees</h1>
      <CorrectionDashboard />
    </div>
  );
}
