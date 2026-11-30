import DashboardSection from "@/components/DashboardSection";
import { serverApi } from "@/lib/serverApi";

export const metadata = { title: "Dashboard — TaskPilot" };

export default async function DashboardPage() {
    const [tasksData, teamData] = await Promise.all([serverApi.getTasks(), serverApi.getTeam()]);

    return (
        <DashboardSection
            initialTasks={tasksData?.tasks ?? []}
            initialTeam={teamData?.members ?? []}
        />
    );
}
