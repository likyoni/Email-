import { apiRequest } from "./queryClient";

export interface Email {
  id: string;
  sender: string;
  subject: string;
  body: string;
  receivedAt: string;
  priority: 'urgent' | 'high' | 'normal' | 'low';
  sentiment: 'positive' | 'neutral' | 'negative';
  status: 'pending' | 'processing' | 'responded' | 'resolved';
  extractedInfo: any;
  responses: AiResponse[];
}

export interface AiResponse {
  id: string;
  emailId: string;
  content: string;
  status: 'draft' | 'sent' | 'revised';
  confidence: number;
  isEdited: boolean;
  createdAt: string;
  sentAt?: string;
}

export interface DashboardStats {
  totalToday: number;
  urgent: number;
  pending: number;
  resolved: number;
  sentimentDistribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

export interface Analytics {
  id: string;
  date: string;
  totalEmails: number;
  urgentEmails: number;
  pendingEmails: number;
  resolvedEmails: number;
  avgResponseTime: number;
  sentimentDistribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

export const api = {
  // Email operations
  async getEmails(): Promise<Email[]> {
    const response = await apiRequest("GET", "/api/emails");
    return response.json();
  },

  async getEmail(id: string): Promise<Email> {
    const response = await apiRequest("GET", `/api/emails/${id}`);
    return response.json();
  },

  async syncEmails(): Promise<{ message: string; emails: number }> {
    const response = await apiRequest("POST", "/api/emails/sync");
    return response.json();
  },

  async sendResponse(emailId: string): Promise<{ message: string }> {
    const response = await apiRequest("POST", `/api/emails/${emailId}/send-response`);
    return response.json();
  },

  // Response operations
  async updateResponse(responseId: string, content: string): Promise<AiResponse> {
    const response = await apiRequest("PUT", `/api/responses/${responseId}`, { content });
    return response.json();
  },

  // Analytics operations
  async getAnalytics(days: number = 7): Promise<Analytics[]> {
    const response = await apiRequest("GET", `/api/analytics?days=${days}`);
    return response.json();
  },

  async getDashboardStats(): Promise<DashboardStats> {
    const response = await apiRequest("GET", "/api/dashboard-stats");
    return response.json();
  },
};
