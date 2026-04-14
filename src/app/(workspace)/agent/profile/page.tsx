import { QueueDashboard } from "@/components/feedback/queue-dashboard";

export default function Profile() {
  return (
    <div className="p-6">
      <h1 className="mb-4 text-xl font-semibold text-gray-900">Mon profil</h1>

      <section className="mb-6">
        <QueueDashboard />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-gray-500">
          Parametres
        </h2>
        <p className="text-sm text-gray-400">Parametres du profil - contenu a venir</p>
      </section>
    </div>
  );
}
