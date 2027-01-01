import { MonitorForm } from "@/components/monitor-form";

export default function NewMonitorPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">New monitor</h1>
      <MonitorForm />
    </div>
  );
}
