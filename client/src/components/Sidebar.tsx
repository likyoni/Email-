import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Inbox, AlertTriangle, Clock, CheckCircle } from "lucide-react";
import type { DashboardStats } from "@/lib/api";

interface SidebarProps {
  selectedFilter: string;
  onFilterChange: (filter: string) => void;
  stats?: DashboardStats;
}

export function Sidebar({ selectedFilter, onFilterChange, stats }: SidebarProps) {
  const filters = [
    {
      id: "all",
      label: "All Support Emails",
      icon: Inbox,
      active: true,
    },
    {
      id: "urgent",
      label: "Urgent Priority",
      icon: AlertTriangle,
      iconColor: "text-red-500",
      count: stats?.urgent,
    },
    {
      id: "pending",
      label: "Pending Response",
      icon: Clock,
      iconColor: "text-amber-500",
      count: stats?.pending,
    },
    {
      id: "resolved",
      label: "Resolved",
      icon: CheckCircle,
      iconColor: "text-green-500",
      count: stats?.resolved,
    },
  ];

  const sentimentData = stats?.sentimentDistribution || { positive: 0, neutral: 0, negative: 0 };

  return (
    <aside className="w-64 border-r border-border bg-card">
      <div className="p-4">
        <div className="space-y-4">
          {/* Filter Section */}
          <div>
            <h3 className="text-sm font-medium mb-3">Filters</h3>
            <div className="space-y-2">
              {filters.map((filter) => {
                const Icon = filter.icon;
                const isActive = selectedFilter === filter.id;
                
                return (
                  <Button
                    key={filter.id}
                    variant={isActive ? "default" : "ghost"}
                    className="w-full justify-start text-sm"
                    onClick={() => onFilterChange(filter.id)}
                    data-testid={`filter-${filter.id}`}
                  >
                    <Icon className={`mr-2 h-4 w-4 ${filter.iconColor || ''}`} />
                    {filter.label}
                    {filter.count !== undefined && (
                      <Badge variant="secondary" className="ml-auto">
                        {filter.count}
                      </Badge>
                    )}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Sentiment Section */}
          <div>
            <h3 className="text-sm font-medium mb-3">Sentiment</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between px-3 py-1">
                <span className="text-sm">Positive</span>
                <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                  {sentimentData.positive}
                </Badge>
              </div>
              <div className="flex items-center justify-between px-3 py-1">
                <span className="text-sm">Neutral</span>
                <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-200">
                  {sentimentData.neutral}
                </Badge>
              </div>
              <div className="flex items-center justify-between px-3 py-1">
                <span className="text-sm">Negative</span>
                <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">
                  {sentimentData.negative}
                </Badge>
              </div>
            </div>
          </div>

          {/* Keywords Section */}
          <div>
            <h3 className="text-sm font-medium mb-3">Keywords</h3>
            <div className="flex flex-wrap gap-1">
              {["Support", "Query", "Request", "Help"].map((keyword) => (
                <Badge key={keyword} variant="secondary" className="text-xs">
                  {keyword}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
