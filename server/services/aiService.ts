import { storage } from '../storage';
import { analyzeSentiment, analyzePriority, extractInformation, generateResponse } from './gemini';
import type { Email, InsertAiResponse } from '@shared/schema';

export class AIService {
  async processEmail(email: Email): Promise<void> {
    try {
      // Update email status to processing
      await storage.updateEmail(email.id, { status: 'processing' });

      // Analyze sentiment
      const sentimentAnalysis = await analyzeSentiment(email.body);
      
      // Analyze priority
      const priorityAnalysis = await analyzePriority(email.body, email.subject);
      
      // Extract information
      const extractedInfo = await extractInformation(email.body, email.sender);

      // Update email with analysis results
      await storage.updateEmail(email.id, {
        sentiment: sentimentAnalysis.sentiment,
        priority: priorityAnalysis.priority,
        extractedInfo,
      });

      // Generate AI response
      const aiResponse = await generateResponse(
        email.body,
        email.subject,
        email.sender,
        sentimentAnalysis.sentiment,
        priorityAnalysis.priority,
        extractedInfo
      );

      // Save AI response
      const responseData: InsertAiResponse = {
        emailId: email.id,
        content: aiResponse.content,
        status: 'draft',
        confidence: Math.round(aiResponse.confidence * 100),
        isEdited: false,
      };

      await storage.createAiResponse(responseData);

      // Update email status
      await storage.updateEmail(email.id, { status: 'responded' });

      console.log(`Processed email ${email.id} with ${priorityAnalysis.priority} priority and ${sentimentAnalysis.sentiment} sentiment`);
    } catch (error) {
      console.error(`Error processing email ${email.id}:`, error);
      await storage.updateEmail(email.id, { status: 'pending' });
    }
  }

  async processEmailBatch(emails: Email[]): Promise<void> {
    // Sort by priority for processing order
    const priorityOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
    const sortedEmails = emails.sort((a, b) => 
      priorityOrder[a.priority as keyof typeof priorityOrder] - 
      priorityOrder[b.priority as keyof typeof priorityOrder]
    );

    // Process urgent emails first
    for (const email of sortedEmails) {
      await this.processEmail(email);
    }
  }

  async updateAnalytics(userId: string): Promise<void> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const emails = await storage.getEmailsByUserId(userId);
      const todayEmails = emails.filter(email => 
        email.receivedAt >= today
      );

      const totalEmails = todayEmails.length;
      const urgentEmails = todayEmails.filter(e => e.priority === 'urgent').length;
      const pendingEmails = todayEmails.filter(e => e.status === 'pending').length;
      const resolvedEmails = todayEmails.filter(e => e.status === 'resolved').length;

      // Calculate average response time for resolved emails
      const resolvedWithResponses = todayEmails.filter(e => 
        e.status === 'resolved' && e.responses.length > 0
      );
      
      let avgResponseTime = 0;
      if (resolvedWithResponses.length > 0) {
        const totalResponseTime = resolvedWithResponses.reduce((acc, email) => {
          const response = email.responses[0];
          if (response.createdAt) {
            return acc + (response.createdAt.getTime() - email.receivedAt.getTime()) / 60000; // minutes
          }
          return acc;
        }, 0);
        avgResponseTime = Math.round(totalResponseTime / resolvedWithResponses.length);
      }

      // Sentiment distribution
      const sentimentDistribution = todayEmails.reduce((acc, email) => {
        acc[email.sentiment] = (acc[email.sentiment] || 0) + 1;
        return acc;
      }, { positive: 0, neutral: 0, negative: 0 });

      await storage.updateDailyAnalytics(userId, today, {
        totalEmails,
        urgentEmails,
        pendingEmails,
        resolvedEmails,
        avgResponseTime,
        sentimentDistribution,
      });
    } catch (error) {
      console.error('Error updating analytics:', error);
    }
  }
}

export const aiService = new AIService();
