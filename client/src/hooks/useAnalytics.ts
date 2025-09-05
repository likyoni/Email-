import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useAnalytics(days: number = 7) {
  return useQuery({
    queryKey: ['/api/analytics', days],
    queryFn: () => api.getAnalytics(days),
  });
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['/api/dashboard-stats'],
    queryFn: () => api.getDashboardStats(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}
