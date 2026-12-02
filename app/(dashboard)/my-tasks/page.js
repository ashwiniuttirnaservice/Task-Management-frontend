import { serverApi } from "@/lib/serverApi";
import EmployeeTasksSection from "@/components/EmployeeTasksSection";

export const metadata = { title: "My Tasks —Uttirna-TaskPilot" };

export default async function MyTasksPage() {
    const tasksData = await serverApi.getMyTasks();
    const tasks = tasksData?.tasks ?? [];

    return (
        <div className="space-y-6">
            <div></div>
            <EmployeeTasksSection initialTasks={tasks} />
        </div>
    );
}
