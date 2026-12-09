import ReportsSection from "@/components/ReportsSection";
import { serverApi } from "@/lib/serverApi";

export const metadata = { title: "Reports — Uttirna-TaskPilot" };

export default async function ReportsPage() {
    const initialData = await serverApi.getReport("daily");
    return <ReportsSection initialData={initialData} />;
}
