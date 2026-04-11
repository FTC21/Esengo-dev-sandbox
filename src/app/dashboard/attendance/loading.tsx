import { FormSkeleton } from "@/components/feedback/skeletons";

export default function AttendanceLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl py-6">
      <h1 className="mb-6 hidden text-2xl font-semibold md:block">Pointage</h1>
      <FormSkeleton fields={4} />
    </div>
  );
}
