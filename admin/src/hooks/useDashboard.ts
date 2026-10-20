import { getDashboardSummary } from "@/services/dashboard_services";
import { useFetch } from "./useFetch";

export const useDashboard = () => useFetch(getDashboardSummary);