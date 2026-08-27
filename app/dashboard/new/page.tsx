import EventForm from "@/components/EventForm";

export default function NewEventPage() {
  return (
    <main className="min-h-screen px-4 py-8 max-w-2xl mx-auto">
      <h1 className="font-display text-2xl mb-6" style={{ color: "var(--green-deep)" }}>
        New Event Request
      </h1>
      <EventForm />
    </main>
  );
}
