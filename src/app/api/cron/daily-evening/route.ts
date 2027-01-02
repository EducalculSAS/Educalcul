import { runCronJobs } from "@/lib/cronDispatch";
import { GET as familyAlerts } from "@/app/api/cron/family-alerts/route";

export const maxDuration = 300;

// Tâches quotidiennes du soir (17 h UTC) : alertes aux parents.
export async function GET(req: Request) {
  return runCronJobs(req, [
    { name: "family-alerts", run: familyAlerts },
  ]);
}
