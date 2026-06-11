"use client";

import { useRouter } from "next/navigation";
import { TaskCreationForm } from "@/components/forms/task-creation-form";

export default function NewTaskPage() {
  const router = useRouter();
  return (
    <main
      className="mx-auto max-w-[420px] bg-[#fcf8ff] p-4"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <button
        type="button"
        onClick={() => router.push("/agent/tasks")}
        className="mb-4 text-sm font-medium text-[#3525cd]"
      >
        ← Retour
      </button>
      <TaskCreationForm onCreated={() => router.push("/agent/tasks")} />
    </main>
  );
}
