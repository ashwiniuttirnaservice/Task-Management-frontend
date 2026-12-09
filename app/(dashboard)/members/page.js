import TeamSection from "@/components/TeamSection";
import { serverApi } from "@/lib/serverApi";

export const metadata = { title: "Members — Uttirna-TaskPilot" };

export default async function MembersPage() {
    const [teamData, tasksData, projectsData] = await Promise.all([
        serverApi.getTeamList(),
        serverApi.getTasks(),
        serverApi.getProjects(),
    ]);

    return (
        <TeamSection
            initialTeam={teamData?.members ?? []}
            initialTasks={tasksData?.tasks ?? []}
            initialProjects={projectsData?.projects ?? []}
        />
    );
}
