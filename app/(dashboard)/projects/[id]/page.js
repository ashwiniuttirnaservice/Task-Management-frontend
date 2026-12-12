import { notFound } from "next/navigation";
import ProjectDetailView from "@/components/ProjectDetailView";
import { serverApi } from "@/lib/serverApi";

export const metadata = { title: "Project — Uttirna-TaskPilot" };

export default async function ProjectDetailPage({ params }) {
    const { id } = params;
    const [projectData, treeData, teamData, projectsData] = await Promise.all([
        serverApi.getProject(id),
        serverApi.getModuleTree(id),
        serverApi.getTeamList(),
        serverApi.getProjects(),
    ]);

    // unknown / malformed id (the API answers 404 / 400 -> null)
    if (!projectData?.project) notFound();

    return (
        <ProjectDetailView
            project={projectData.project}
            initialTree={treeData?.modules ?? []}
            initialTeam={teamData?.members ?? []}
            initialProjects={projectsData?.projects ?? []}
        />
    );
}
