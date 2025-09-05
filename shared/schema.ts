import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  emailProvider: text("email_provider"), // 'gmail', 'outlook', 'imap'
  emailConfig: jsonb("email_config"), // Provider-specific config
  createdAt: timestamp("created_at").defaultNow(),
});

export const emails = pgTable("emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  messageId: text("message_id").notNull(), // External email ID
  sender: text("sender").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  receivedAt: timestamp("received_at").notNull(),
  priority: text("priority").notNull(), // 'urgent', 'high', 'normal', 'low'
  sentiment: text("sentiment").notNull(), // 'positive', 'neutral', 'negative'
  status: text("status").notNull().default('pending'), // 'pending', 'processing', 'responded', 'resolved'
  extractedInfo: jsonb("extracted_info"), // Contact details, requirements, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const aiResponses = pgTable("ai_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  emailId: varchar("email_id").notNull().references(() => emails.id),
  content: text("content").notNull(),
  status: text("status").notNull().default('draft'), // 'draft', 'sent', 'revised'
  confidence: integer("confidence"), // 0-100
  isEdited: boolean("is_edited").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  sentAt: timestamp("sent_at"),
});

export const analytics = pgTable("analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  date: timestamp("date").notNull(),
  totalEmails: integer("total_emails").default(0),
  urgentEmails: integer("urgent_emails").default(0),
  pendingEmails: integer("pending_emails").default(0),
  resolvedEmails: integer("resolved_emails").default(0),
  avgResponseTime: integer("avg_response_time"), // in minutes
  sentimentDistribution: jsonb("sentiment_distribution"), // {positive: x, neutral: y, negative: z}
});

export const emailsRelations = relations(emails, ({ one, many }) => ({
  user: one(users, {
    fields: [emails.userId],
    references: [users.id],
  }),
  responses: many(aiResponses),
}));

export const aiResponsesRelations = relations(aiResponses, ({ one }) => ({
  email: one(emails, {
    fields: [aiResponses.emailId],
    references: [emails.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  emails: many(emails),
  analytics: many(analytics),
}));

export const analyticsRelations = relations(analytics, ({ one }) => ({
  user: one(users, {
    fields: [analytics.userId],
    references: [users.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertEmailSchema = createInsertSchema(emails).omit({
  id: true,
  createdAt: true,
});

export const insertAiResponseSchema = createInsertSchema(aiResponses).omit({
  id: true,
  createdAt: true,
  sentAt: true,
});

export const insertAnalyticsSchema = createInsertSchema(analytics).omit({
  id: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertEmail = z.infer<typeof insertEmailSchema>;
export type Email = typeof emails.$inferSelect;
export type InsertAiResponse = z.infer<typeof insertAiResponseSchema>;
export type AiResponse = typeof aiResponses.$inferSelect;
export type InsertAnalytics = z.infer<typeof insertAnalyticsSchema>;
export type Analytics = typeof analytics.$inferSelect;

export type EmailWithResponse = Email & {
  responses: AiResponse[];
};
