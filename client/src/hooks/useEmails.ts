import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type Email } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export function useEmails() {
  return useQuery({
    queryKey: ['/api/emails'],
    queryFn: () => api.getEmails(),
  });
}

export function useEmail(id: string) {
  return useQuery({
    queryKey: ['/api/emails', id],
    queryFn: () => api.getEmail(id),
    enabled: !!id,
  });
}

export function useSyncEmails() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: api.syncEmails,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
      toast({
        title: "Emails Synced",
        description: `${data.emails} new emails synced successfully`,
      });
    },
    onError: (error) => {
      toast({
        title: "Sync Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useSendResponse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (emailId: string) => api.sendResponse(emailId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard-stats'] });
      toast({
        title: "Response Sent",
        description: data.message,
      });
    },
    onError: (error) => {
      toast({
        title: "Send Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateResponse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ responseId, content }: { responseId: string; content: string }) =>
      api.updateResponse(responseId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails'] });
      toast({
        title: "Response Updated",
        description: "AI response has been saved",
      });
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
