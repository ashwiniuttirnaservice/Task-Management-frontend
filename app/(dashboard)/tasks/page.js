import TasksSection from "@/components/TasksSection";
import { serverApi } from "@/lib/serverApi";

export const metadata = { title: "Tasks — Uttirna-TaskPilot" };

export default async function TasksPage() {
    const [tasksData, teamData, projectsData] = await Promise.all([
        serverApi.getTasks(),
        serverApi.getTeamList(),
        serverApi.getProjects(),
    ]);

    return (
        <TasksSection
            initialTasks={tasksData?.tasks ?? []}
            initialTeam={teamData?.members ?? []}
            initialProjects={projectsData?.projects ?? []}
        />
    );
}
