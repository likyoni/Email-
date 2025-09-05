import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { emailService, type EmailConfig } from "./services/emailService";
import { aiService } from "./services/aiService";
import { insertEmailSchema } from "@shared/schema";
import cron from 'node-cron';

export async function registerRoutes(app: Express): Promise<Server> {
  // Mock user for demo purposes - in real app, use authentication
  let DEMO_USER_ID: string;
  
  // Ensure demo user exists and get the correct ID
  try {
    let demoUser = await storage.getUserByUsername("demo");
    if (!demoUser) {
      demoUser = await storage.createUser({
        username: "demo",
        password: "demo",
        emailProvider: "gmail",
        emailConfig: {
          type: "gmail",
          credentials: {} // Will be populated with OAuth tokens
        }
      });
    }
    DEMO_USER_ID = demoUser.id;
    console.log(`Using demo user ID: ${DEMO_USER_ID}`);
  } catch (error) {
    console.error("Error creating demo user:", error);
    throw error;
  }

  // Get all emails for the dashboard
  app.get("/api/emails", async (req, res) => {
    try {
      const emails = await storage.getEmailsByUserId(DEMO_USER_ID);
      res.json(emails);
    } catch (error) {
      console.error("Error fetching emails:", error);
      res.status(500).json({ message: "Failed to fetch emails" });
    }
  });

  // Get specific email with details
  app.get("/api/emails/:id", async (req, res) => {
    try {
      const email = await storage.getEmailById(req.params.id);
      if (!email) {
        return res.status(404).json({ message: "Email not found" });
      }
      res.json(email);
    } catch (error) {
      console.error("Error fetching email:", error);
      res.status(500).json({ message: "Failed to fetch email" });
    }
  });

  // Manually sync emails
  app.post("/api/emails/sync", async (req, res) => {
    try {
      const user = await storage.getUserByUsername("demo");
      if (!user || !user.emailConfig) {
        return res.status(400).json({ message: "Email configuration not found" });
      }

      const config = user.emailConfig as EmailConfig;
      const fetchedEmails = await emailService.fetchEmails(DEMO_USER_ID, config);
      
      const savedEmails = [];
      for (const emailData of fetchedEmails) {
        const email = await storage.createEmail(emailData);
        savedEmails.push(email);
      }

      // Process emails with AI in background
      setTimeout(async () => {
        await aiService.processEmailBatch(savedEmails);
        await aiService.updateAnalytics(DEMO_USER_ID);
      }, 0);

      res.json({ 
        message: `Synced ${savedEmails.length} new emails`,
        emails: savedEmails.length 
      });
    } catch (error) {
      console.error("Error syncing emails:", error);
      res.status(500).json({ message: `Failed to sync emails: ${error}` });
    }
  });

  // Send AI response
  app.post("/api/emails/:id/send-response", async (req, res) => {
    try {
      const email = await storage.getEmailById(req.params.id);
      if (!email) {
        return res.status(404).json({ message: "Email not found" });
      }

      const response = email.responses[0];
      if (!response) {
        return res.status(404).json({ message: "No response found" });
      }

      const user = await storage.getUserByUsername("demo");
      if (!user || !user.emailConfig) {
        return res.status(400).json({ message: "Email configuration not found" });
      }

      const config = user.emailConfig as EmailConfig;
      const success = await emailService.sendResponse(
        config,
        email.sender,
        `Re: ${email.subject}`,
        response.content
      );

      if (success) {
        await storage.updateAiResponse(response.id, {
          status: 'sent',
          sentAt: new Date(),
        });
        await storage.updateEmail(email.id, { status: 'resolved' });
        res.json({ message: "Response sent successfully" });
      } else {
        res.status(500).json({ message: "Failed to send response" });
      }
    } catch (error) {
      console.error("Error sending response:", error);
      res.status(500).json({ message: "Failed to send response" });
    }
  });

  // Update AI response
  app.put("/api/responses/:id", async (req, res) => {
    try {
      const { content } = req.body;
      const response = await storage.updateAiResponse(req.params.id, {
        content,
        isEdited: true,
      });
      res.json(response);
    } catch (error) {
      console.error("Error updating response:", error);
      res.status(500).json({ message: "Failed to update response" });
    }
  });

  // Get analytics data
  app.get("/api/analytics", async (req, res) => {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const analytics = await storage.getAnalyticsByUserId(DEMO_USER_ID, days);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Get dashboard stats
  app.get("/api/dashboard-stats", async (req, res) => {
    try {
      const emails = await storage.getEmailsByUserId(DEMO_USER_ID);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todayEmails = emails.filter(email => 
        email.receivedAt >= today
      );

      const stats = {
        totalToday: todayEmails.length,
        urgent: todayEmails.filter(e => e.priority === 'urgent').length,
        pending: todayEmails.filter(e => e.status === 'pending').length,
        resolved: todayEmails.filter(e => e.status === 'resolved').length,
        sentimentDistribution: todayEmails.reduce((acc, email) => {
          acc[email.sentiment] = (acc[email.sentiment] || 0) + 1;
          return acc;
        }, { positive: 0, neutral: 0, negative: 0 })
      };

      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Schedule automatic email sync every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    try {
      console.log('Running scheduled email sync...');
      const user = await storage.getUserByUsername("demo");
      if (user && user.emailConfig) {
        const config = user.emailConfig as EmailConfig;
        const fetchedEmails = await emailService.fetchEmails(DEMO_USER_ID, config);
        
        if (fetchedEmails.length > 0) {
          const savedEmails = [];
          for (const emailData of fetchedEmails) {
            const email = await storage.createEmail(emailData);
            savedEmails.push(email);
          }
          
          await aiService.processEmailBatch(savedEmails);
          await aiService.updateAnalytics(DEMO_USER_ID);
          console.log(`Auto-synced ${savedEmails.length} emails`);
        }
      }
    } catch (error) {
      console.error('Error in scheduled email sync:', error);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
