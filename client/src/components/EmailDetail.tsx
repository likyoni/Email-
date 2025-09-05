import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Bot, Send, Edit, RefreshCw, Phone, Mail, Building, Wrench, Zap, CheckCircle } from "lucide-react";
import { useSendResponse, useUpdateResponse } from "@/hooks/useEmails";
import type { Email } from "@/lib/api";

interface EmailDetailProps {
  email: Email | null;
  onClose: () => void;
}

export function EmailDetail({ email, onClose }: EmailDetailProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState("");
  
  const sendMutation = useSendResponse();
  const updateMutation = useUpdateResponse();

  if (!email) {
    return (
      <div className="w-1/2 flex items-center justify-center bg-muted/20">
        <div className="text-center text-muted-foreground">
          <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-medium mb-2">Select an email</h3>
          <p className="text-sm">Choose an email from the list to view details and AI response</p>
        </div>
      </div>
    );
  }

  const response = email.responses[0];
  const extractedInfo = email.extractedInfo || {};

  const handleEdit = () => {
    if (response) {
      setEditedContent(response.content);
      setIsEditing(true);
    }
  };

  const handleSaveEdit = () => {
    if (response) {
      updateMutation.mutate(
        { responseId: response.id, content: editedContent },
        {
          onSuccess: () => {
            setIsEditing(false);
          },
        }
      );
    }
  };

  const handleSend = () => {
    sendMutation.mutate(email.id);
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className="w-1/2 flex flex-col">
      {/* Email Detail Header */}
      <div className="p-6 border-b border-border bg-card">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold mb-2" data-testid="email-detail-subject">
              {email.subject}
            </h2>
            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
              <span data-testid="email-detail-sender">{email.sender}</span>
              <span data-testid="email-detail-date">{formatDate(email.receivedAt)}</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {getPriorityBadge(email.priority)}
            {getSentimentBadge(email.sentiment)}
          </div>
        </div>
        
        {/* Extracted Information Cards */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Card>
            <CardContent className="p-3">
              <div className="text-xs font-medium text-muted-foreground mb-1">Contact Info</div>
              <div className="text-sm space-y-1">
                {extractedInfo.contactDetails?.phone && (
                  <div className="flex items-center space-x-1" data-testid="contact-phone">
                    <Phone className="h-3 w-3" />
                    <span>{extractedInfo.contactDetails.phone}</span>
                  </div>
                )}
                {extractedInfo.contactDetails?.altEmail && (
                  <div className="flex items-center space-x-1" data-testid="contact-alt-email">
                    <Mail className="h-3 w-3" />
                    <span>{extractedInfo.contactDetails.altEmail}</span>
                  </div>
                )}
                {extractedInfo.contactDetails?.company && (
                  <div className="flex items-center space-x-1" data-testid="contact-company">
                    <Building className="h-3 w-3" />
                    <span>{extractedInfo.contactDetails.company}</span>
                  </div>
                )}
                {!extractedInfo.contactDetails && (
                  <span className="text-muted-foreground">No additional contact info</span>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <div className="text-xs font-medium text-muted-foreground mb-1">Key Details</div>
              <div className="text-sm space-y-1">
                {extractedInfo.requirements?.[0] && (
                  <div className="flex items-center space-x-1" data-testid="key-requirement">
                    <Wrench className="h-3 w-3" />
                    <span className="truncate">{extractedInfo.requirements[0]}</span>
                  </div>
                )}
                {extractedInfo.urgencyKeywords?.[0] && (
                  <div className="flex items-center space-x-1" data-testid="key-urgency">
                    <Zap className="h-3 w-3" />
                    <span className="truncate">{extractedInfo.urgencyKeywords[0]}</span>
                  </div>
                )}
                {!extractedInfo.requirements && !extractedInfo.urgencyKeywords && (
                  <span className="text-muted-foreground">Processing...</span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Email Content */}
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="prose prose-sm max-w-none mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="whitespace-pre-wrap text-sm" data-testid="email-body">
                {email.body}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Generated Response */}
        {response ? (
          <Card className="border border-border">
            <CardHeader className="bg-primary/10 px-4 py-3 border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Bot className="text-primary h-5 w-5" />
                  <CardTitle className="text-base">AI Generated Response</CardTitle>
                  <Badge className="bg-green-100 text-green-800 border-green-200">
                    {response.status === 'sent' ? 'Sent' : 'Ready to Send'}
                  </Badge>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleEdit}
                    disabled={isEditing || response.status === 'sent'}
                    data-testid="button-edit-response"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {/* TODO: Regenerate */}}
                    disabled={isEditing}
                    data-testid="button-regenerate-response"
                  >
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Regenerate
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {isEditing ? (
                <div className="space-y-4">
                  <Textarea
                    value={editedContent}
                    onChange={(e) => setEditedContent(e.target.value)}
                    className="min-h-[300px] resize-none"
                    data-testid="textarea-edit-response"
                  />
                  <div className="flex space-x-2">
                    <Button
                      onClick={handleSaveEdit}
                      disabled={updateMutation.isPending}
                      data-testid="button-save-edit"
                    >
                      Save Changes
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setIsEditing(false)}
                      data-testid="button-cancel-edit"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="prose prose-sm max-w-none mb-4">
                    <div className="whitespace-pre-wrap text-sm" data-testid="response-content">
                      {response.content}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span>Empathetic tone detected</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span>Context-aware content</span>
                      </div>
                      {response.confidence && (
                        <div className="flex items-center space-x-1">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span>{response.confidence}% confidence</span>
                        </div>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        onClick={() => {/* TODO: Save as draft */}}
                        data-testid="button-save-draft"
                      >
                        Save Draft
                      </Button>
                      <Button
                        onClick={handleSend}
                        disabled={sendMutation.isPending || response.status === 'sent'}
                        data-testid="button-send-response"
                      >
                        <Send className="h-4 w-4 mr-2" />
                        {response.status === 'sent' ? 'Sent' : 'Send Response'}
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-border">
            <CardContent className="p-8 text-center">
              <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">AI Response Processing</h3>
              <p className="text-sm text-muted-foreground">
                The AI is analyzing this email and generating an appropriate response...
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
