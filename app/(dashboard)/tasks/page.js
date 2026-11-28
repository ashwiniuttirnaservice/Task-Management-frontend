import TasksSection from "@/components/TasksSection";
import { serverApi }  from "@/lib/serverApi";

export const metadata = { title: "Tasks — TaskPilot" };

export default async function TasksPage() {
  const [tasksData, teamData] = await Promise.all([
    serverApi.getTasks(),
    serverApi.getTeam(),
  ]);

  return (
    <TasksSection
      initialTasks={tasksData?.tasks   ?? []}
      initialTeam={teamData?.members   ?? []}
    />
  );
}
