import { AuditViewer } from "@/components/audit/audit-viewer";

export default function AuditLog() {
  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="mb-6 text-xl font-semibold text-gray-900">Journal d&apos;audit</h1>
      <AuditViewer />
    </div>
  );
}
