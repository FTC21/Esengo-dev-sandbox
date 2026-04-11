import { AttendancePanel } from "./attendance-panel";

export default function AttendancePage() {
  return (
    <div className="mx-auto w-full max-w-3xl py-6">
      <h1 className="mb-6 hidden text-2xl font-semibold md:block">Pointage</h1>
      <AttendancePanel />
    </div>
  );
}
