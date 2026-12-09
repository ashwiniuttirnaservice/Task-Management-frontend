import ProjectsSection from "@/components/ProjectsSection";
import { serverApi } from "@/lib/serverApi";

export const metadata = { title: "Projects — Uttirna-TaskPilot" };

export default async function ProjectsPage() {
    const [projectsData, teamData] = await Promise.all([
        serverApi.getProjects(),
        serverApi.getTeamList(),
    ]);
    return (
        <ProjectsSection
            initialProjects={projectsData?.projects ?? []}
            initialTeam={teamData?.members ?? []}
        />
    );
}
