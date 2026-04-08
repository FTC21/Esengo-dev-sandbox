import { AttendancePanel } from "./attendance-panel";

export default function AttendancePage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-6">
      <h1 className="mb-6 text-2xl font-semibold">Pointage</h1>
      <AttendancePanel />
    </div>
  );
}
