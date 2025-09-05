import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Phone, Mail, Building, Star, Bot, Clock, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Email, DashboardStats } from "@/lib/api";

interface EmailListProps {
  emails: Email[];
  selectedEmailId: string | null;
  onSelectEmail: (id: string) => void;
  stats?: DashboardStats;
  isLoading: boolean;
}

export function EmailList({ emails, selectedEmailId, onSelectEmail, stats, isLoading }: EmailListProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'border-l-red-500 bg-red-50/30';
      case 'high': return 'border-l-amber-500';
      case 'normal': return 'border-l-blue-500';
      case 'low': return 'border-l-green-500';
      default: return 'border-l-gray-500';
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'urgent': return <Badge className="bg-red-500 text-white">URGENT</Badge>;
      case 'high': return <Badge className="bg-amber-500 text-white">HIGH</Badge>;
      case 'normal': return <Badge className="bg-blue-500 text-white">NORMAL</Badge>;
      case 'low': return <Badge className="bg-green-500 text-white">LOW</Badge>;
      default: return <Badge variant="secondary">NORMAL</Badge>;
    }
  };

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return <Badge className="bg-green-100 text-green-800 border-green-200">Positive</Badge>;
      case 'negative': return <Badge className="bg-red-100 text-red-800 border-red-200">Negative</Badge>;
      case 'neutral': return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Neutral</Badge>;
      default: return <Badge variant="secondary">Neutral</Badge>;
    }
  };

  const getStatusIcon = (email: Email) => {
    if (email.status === 'resolved') {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    } else if (email.responses.length > 0) {
      return <Bot className="h-4 w-4 text-primary" />;
    } else {
      return <Clock className="h-4 w-4 text-amber-500" />;
    }
  };

  const getStatusText = (email: Email) => {
    if (email.status === 'resolved') {
      return <span className="text-xs text-green-600">Resolved</span>;
    } else if (email.responses.length > 0) {
      return <span className="text-xs text-primary">AI Response Ready</span>;
    } else {
      return <span className="text-xs text-amber-600">Processing...</span>;
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) {
      return `${diffMins} min ago`;
    } else if (diffMins < 1440) {
      return `${Math.floor(diffMins / 60)} hours ago`;
    } else {
      return `${Math.floor(diffMins / 1440)} days ago`;
    }
  };

  const extractContactInfo = (extractedInfo: any) => {
    if (!extractedInfo || !extractedInfo.contactDetails) return null;
    
    const { phone, altEmail, company } = extractedInfo.contactDetails;
    if (phone) return { type: 'phone', value: phone, icon: Phone };
    if (altEmail) return { type: 'email', value: altEmail, icon: Mail };
    if (company) return { type: 'company', value: company, icon: Building };
    return null;
  };

  if (isLoading) {
    return (
      <div className="w-1/2 border-r border-border">
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="grid grid-cols-4 gap-4 text-center">
            {[...Array(4)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-8 w-16 mx-auto mb-1" />
                <Skeleton className="h-4 w-12 mx-auto" />
              </div>
            ))}
          </div>
        </div>
        <div className="divide-y divide-border">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-20" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="mb-2">
                <Skeleton className="h-4 w-32 mb-1" />
                <Skeleton className="h-4 w-48" />
              </div>
              <Skeleton className="h-4 w-full mb-2" />
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-1/2 border-r border-border overflow-y-auto">
      {/* Stats Header */}
      <div className="p-4 border-b border-border bg-muted/30">
        <div className="grid grid-cols-4 gap-4 text-center">
          <div data-testid="stat-total">
            <div className="text-2xl font-bold text-primary">{stats?.totalToday || 0}</div>
            <div className="text-xs text-muted-foreground">Total Today</div>
          </div>
          <div data-testid="stat-urgent">
            <div className="text-2xl font-bold text-red-600">{stats?.urgent || 0}</div>
            <div className="text-xs text-muted-foreground">Urgent</div>
          </div>
          <div data-testid="stat-pending">
            <div className="text-2xl font-bold text-amber-600">{stats?.pending || 0}</div>
            <div className="text-xs text-muted-foreground">Pending</div>
          </div>
          <div data-testid="stat-resolved">
            <div className="text-2xl font-bold text-green-600">{stats?.resolved || 0}</div>
            <div className="text-xs text-muted-foreground">Resolved</div>
          </div>
        </div>
      </div>

      {/* Email List */}
      <div className="divide-y divide-border">
        {emails.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">No emails found</h3>
            <p className="text-sm">Click "Sync Emails" to fetch new support emails</p>
          </div>
        ) : (
          emails.map((email) => {
            const contactInfo = extractContactInfo(email.extractedInfo);
            const isSelected = selectedEmailId === email.id;
            
            return (
              <div
                key={email.id}
                className={cn(
                  "p-4 hover:bg-accent cursor-pointer border-l-4 transition-colors",
                  getPriorityColor(email.priority),
                  isSelected && "bg-accent"
                )}
                onClick={() => onSelectEmail(email.id)}
                data-testid={`email-item-${email.id}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    {getPriorityBadge(email.priority)}
                    {getSentimentBadge(email.sentiment)}
                  </div>
                  <span className="text-xs text-muted-foreground" data-testid={`email-time-${email.id}`}>
                    {formatTime(email.receivedAt)}
                  </span>
                </div>
                <div className="mb-2">
                  <div className="font-medium text-sm mb-1" data-testid={`email-sender-${email.id}`}>
                    {email.sender}
                  </div>
                  <div className="text-sm font-medium text-foreground line-clamp-1" data-testid={`email-subject-${email.id}`}>
                    {email.subject}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3" data-testid={`email-preview-${email.id}`}>
                  {email.body}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    {contactInfo ? (
                      <>
                        <contactInfo.icon className="h-3 w-3" />
                        <span>{contactInfo.value}</span>
                      </>
                    ) : email.extractedInfo?.requirements?.[0] ? (
                      <>
                        <Star className="h-3 w-3 text-yellow-500" />
                        <span className="truncate max-w-24">{email.extractedInfo.requirements[0]}</span>
                      </>
                    ) : null}
                  </div>
                  <div className="flex items-center space-x-1">
                    {getStatusIcon(email)}
                    {getStatusText(email)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
