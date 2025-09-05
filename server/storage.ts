import { users, emails, aiResponses, analytics, type User, type InsertUser, type Email, type InsertEmail, type AiResponse, type InsertAiResponse, type Analytics, type InsertAnalytics, type EmailWithResponse } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Email operations
  createEmail(email: InsertEmail): Promise<Email>;
  getEmailsByUserId(userId: string): Promise<EmailWithResponse[]>;
  getEmailById(id: string): Promise<EmailWithResponse | undefined>;
  updateEmail(id: string, updates: Partial<Email>): Promise<Email>;
  
  // AI Response operations
  createAiResponse(response: InsertAiResponse): Promise<AiResponse>;
  updateAiResponse(id: string, updates: Partial<AiResponse>): Promise<AiResponse>;
  
  // Analytics operations
  createAnalytics(analytics: InsertAnalytics): Promise<Analytics>;
  getAnalyticsByUserId(userId: string, days?: number): Promise<Analytics[]>;
  updateDailyAnalytics(userId: string, date: Date, updates: Partial<Analytics>): Promise<Analytics>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createEmail(insertEmail: InsertEmail): Promise<Email> {
    const [email] = await db
      .insert(emails)
      .values(insertEmail)
      .returning();
    return email;
  }

  async getEmailsByUserId(userId: string): Promise<EmailWithResponse[]> {
    const emailsWithResponses = await db
      .select()
      .from(emails)
      .leftJoin(aiResponses, eq(emails.id, aiResponses.emailId))
      .where(eq(emails.userId, userId))
      .orderBy(desc(emails.receivedAt));

    // Group by email and collect responses
    const grouped = emailsWithResponses.reduce((acc, row) => {
      const email = row.emails;
      const response = row.ai_responses;
      
      if (!acc[email.id]) {
        acc[email.id] = { ...email, responses: [] };
      }
      
      if (response) {
        acc[email.id].responses.push(response);
      }
      
      return acc;
    }, {} as Record<string, EmailWithResponse>);

    return Object.values(grouped);
  }

  async getEmailById(id: string): Promise<EmailWithResponse | undefined> {
    const emailWithResponses = await db
      .select()
      .from(emails)
      .leftJoin(aiResponses, eq(emails.id, aiResponses.emailId))
      .where(eq(emails.id, id));

    if (emailWithResponses.length === 0) return undefined;

    const email = emailWithResponses[0].emails;
    const responses = emailWithResponses
      .filter(row => row.ai_responses)
      .map(row => row.ai_responses!);

    return { ...email, responses };
  }

  async updateEmail(id: string, updates: Partial<Email>): Promise<Email> {
    const [email] = await db
      .update(emails)
      .set(updates)
      .where(eq(emails.id, id))
      .returning();
    return email;
  }

  async createAiResponse(insertResponse: InsertAiResponse): Promise<AiResponse> {
    const [response] = await db
      .insert(aiResponses)
      .values(insertResponse)
      .returning();
    return response;
  }

  async updateAiResponse(id: string, updates: Partial<AiResponse>): Promise<AiResponse> {
    const [response] = await db
      .update(aiResponses)
      .set(updates)
      .where(eq(aiResponses.id, id))
      .returning();
    return response;
  }

  async createAnalytics(insertAnalytics: InsertAnalytics): Promise<Analytics> {
    const [analyticsRecord] = await db
      .insert(analytics)
      .values(insertAnalytics)
      .returning();
    return analyticsRecord;
  }

  async getAnalyticsByUserId(userId: string, days: number = 7): Promise<Analytics[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return await db
      .select()
      .from(analytics)
      .where(and(
        eq(analytics.userId, userId),
        gte(analytics.date, startDate)
      ))
      .orderBy(desc(analytics.date));
  }

  async updateDailyAnalytics(userId: string, date: Date, updates: Partial<Analytics>): Promise<Analytics> {
    const dateStr = date.toISOString().split('T')[0];
    const existingRecord = await db
      .select()
      .from(analytics)
      .where(and(
        eq(analytics.userId, userId),
        sql`DATE(${analytics.date}) = ${dateStr}`
      ));

    if (existingRecord.length > 0) {
      const [updated] = await db
        .update(analytics)
        .set(updates)
        .where(eq(analytics.id, existingRecord[0].id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(analytics)
        .values({
          userId,
          date,
          ...updates,
        })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
