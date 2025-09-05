import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { EmailList } from "@/components/EmailList";
import { EmailDetail } from "@/components/EmailDetail";
import { AnalyticsModal } from "@/components/AnalyticsModal";
import { Button } from "@/components/ui/button";
import { useEmails, useSyncEmails } from "@/hooks/useEmails";
import { useDashboardStats } from "@/hooks/useAnalytics";
import { BarChart3, RefreshCw, Bot } from "lucide-react";

export default function Dashboard() {
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState("all");

  const { data: emails = [], isLoading } = useEmails();
  const { data: stats } = useDashboardStats();
  const syncMutation = useSyncEmails();

  const filteredEmails = emails.filter((email) => {
    switch (selectedFilter) {
      case "urgent":
        return email.priority === "urgent";
      case "pending":
        return email.status === "pending";
      case "resolved":
        return email.status === "resolved";
      default:
        return true;
    }
  });

  const selectedEmail = selectedEmailId 
    ? emails.find(email => email.id === selectedEmailId) 
    : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Bot className="text-primary text-2xl" />
              <h1 className="text-xl font-semibold" data-testid="header-title">AI Communication Assistant</h1>
            </div>
            <div className="hidden md:flex items-center space-x-1 text-sm text-muted-foreground">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Connected to Gmail</span>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              data-testid="button-sync-emails"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
              Sync Emails
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-medium">
                JS
              </div>
              <span className="text-sm font-medium hidden sm:block">John Smith</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-73px)]">
        {/* Sidebar */}
        <Sidebar
          selectedFilter={selectedFilter}
          onFilterChange={setSelectedFilter}
          stats={stats}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          <div className="h-full flex">
            {/* Email List */}
            <EmailList
              emails={filteredEmails}
              selectedEmailId={selectedEmailId}
              onSelectEmail={setSelectedEmailId}
              stats={stats}
              isLoading={isLoading}
            />

            {/* Email Detail */}
            <EmailDetail
              email={selectedEmail}
              onClose={() => setSelectedEmailId(null)}
            />
          </div>
        </main>
      </div>

      {/* Floating Analytics Button */}
      <Button
        onClick={() => setShowAnalytics(true)}
        className="fixed bottom-6 right-6 w-16 h-16 rounded-full shadow-lg"
        data-testid="button-open-analytics"
      >
        <BarChart3 className="h-6 w-6" />
      </Button>

      {/* Analytics Modal */}
      <AnalyticsModal
        isOpen={showAnalytics}
        onClose={() => setShowAnalytics(false)}
      />
    </div>
  );
}
