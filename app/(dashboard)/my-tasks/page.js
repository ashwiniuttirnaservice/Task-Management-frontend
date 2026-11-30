import { serverApi } from "@/lib/serverApi";
import EmployeeTasksSection from "@/components/EmployeeTasksSection";

export const metadata = { title: "My Tasks — TaskPilot" };

export default async function MyTasksPage() {
    const tasksData = await serverApi.getMyTasks();
    const tasks = tasksData?.tasks ?? [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-text-primary font-display">My Tasks</h1>
                <p className="text-sm text-text-muted mt-1">
                    Your assigned tasks — today, upcoming, and past.
                </p>
            </div>
            <EmployeeTasksSection initialTasks={tasks} />
        </div>
    );
}
