import { storage } from './storage';
import { aiService } from './services/aiService';
import type { InsertEmail } from '@shared/schema';

const DEMO_USER_ID = "demo-user";

const sampleEmails: Omit<InsertEmail, 'userId'>[] = [
  {
    messageId: "msg001",
    sender: "john.smith@techcorp.com",
    subject: "Urgent: System access blocked - cannot work",
    body: `Hi Support Team,

I'm unable to access the system and I'm completely blocked from doing my work. This is critical as I have a client presentation in 2 hours and need to access the customer data immediately.

The error message says "Authentication failed" but I'm using the correct credentials. This has been happening since this morning and I've tried resetting my password twice.

Please help ASAP!

John Smith
Senior Sales Manager
TechCorp Solutions
Phone: (555) 123-4567`,
    receivedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    priority: 'normal',
    sentiment: 'neutral',
    status: 'pending',
    extractedInfo: {},
  },
  {
    messageId: "msg002",
    sender: "sarah.johnson@startup.io",
    subject: "Integration help needed with API",
    body: `Hello,

I'm working on integrating your API into our platform and I'm having some issues with the authentication flow. The documentation mentions OAuth 2.0 but the example code doesn't seem to match what's described.

Could you please provide a working example of the authentication process? I'm specifically having trouble with the token refresh mechanism.

Thanks for your help!

Best regards,
Sarah Johnson
Lead Developer
sarah.johnson@startup.io
Startup Solutions Inc.`,
    receivedAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
    priority: 'normal',
    sentiment: 'neutral',
    status: 'pending',
    extractedInfo: {},
  },
  {
    messageId: "msg003",
    sender: "angry.customer@email.com",
    subject: "Terrible service - demand immediate refund",
    body: `This is absolutely unacceptable!

I've been trying to get help for 3 weeks and nobody responds to my emails. Your product doesn't work as advertised and I want my money back immediately.

I'm extremely frustrated with the poor customer service and will be posting negative reviews if this isn't resolved today. This is the worst experience I've ever had with any company.

I need this fixed NOW or I want a full refund.

Customer ID: CUS789123`,
    receivedAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
    priority: 'normal',
    sentiment: 'neutral',
    status: 'pending',
    extractedInfo: {},
  },
  {
    messageId: "msg004",
    sender: "happy.user@gmail.com",
    subject: "General query about subscription options",
    body: `Hi there!

I'm really loving your product so far! The user interface is intuitive and the features work exactly as expected. Great job on the design.

I have a quick question about upgrading my subscription. I'm currently on the basic plan but I'm interested in the premium features. Could you tell me more about what's included in the premium plan and how the billing works?

Also, is there a discount for annual subscriptions?

Thanks so much for the excellent service!

Best,
Emily Chen
emily.chen@company.com
Marketing Director`,
    receivedAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
    priority: 'normal',
    sentiment: 'neutral',
    status: 'pending',
    extractedInfo: {},
  },
  {
    messageId: "msg005",
    sender: "support@enterprise.com",
    subject: "Critical: Production system down - emergency support needed",
    body: `URGENT: Our production system is completely down and affecting 10,000+ users.

Error details:
- Server returning 500 errors
- Database connection timeouts
- API endpoints unresponsive
- Started at 2:15 PM EST

This is a P1 incident affecting our entire customer base. We need immediate escalation to your engineering team.

Our incident ID: INC-789456
Direct line: (555) 999-8888
Contact: Mike Rodriguez, DevOps Lead

Please call immediately - this cannot wait for email response.

Mike Rodriguez
DevOps Team Lead
Enterprise Solutions Corp
Phone: (555) 999-8888 ext 123
mike.rodriguez@enterprise.com`,
    receivedAt: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
    priority: 'normal',
    sentiment: 'neutral',
    status: 'pending',
    extractedInfo: {},
  },
  {
    messageId: "msg006",
    sender: "newbie@learner.edu",
    subject: "Help with getting started",
    body: `Hello support team,

I'm new to your platform and I'm having trouble understanding how to get started. I've watched the tutorial videos but I'm still confused about how to set up my first project.

Could someone please walk me through the basic setup process? I'm not very technical, so simple instructions would be really helpful.

I'm excited to start using your product but just need a little guidance to get going.

Thank you for your patience!

Alex Thompson
Student
University of Technology`,
    receivedAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
    priority: 'normal',
    sentiment: 'neutral',
    status: 'pending',
    extractedInfo: {},
  },
];

export async function populateSampleData() {
  try {
    console.log('Creating demo user...');
    
    // Ensure demo user exists
    let demoUser = await storage.getUserByUsername("demo");
    if (!demoUser) {
      demoUser = await storage.createUser({
        username: "demo",
        password: "demo",
        emailProvider: "gmail",
        emailConfig: {
          type: "gmail",
          credentials: {} // Demo mode - no real credentials needed
        }
      });
      console.log('Demo user created:', demoUser.id);
    } else {
      console.log('Demo user already exists:', demoUser.id);
    }

    console.log('Adding sample emails...');
    
    const emails = [];
    for (const emailData of sampleEmails) {
      const email = await storage.createEmail({
        ...emailData,
        userId: demoUser.id,
      });
      emails.push(email);
      console.log(`Created email: ${email.subject}`);
    }

    console.log('Processing emails with AI...');
    
    // Process each email with AI
    for (const email of emails) {
      await aiService.processEmail(email);
      console.log(`Processed email: ${email.subject}`);
    }

    // Update analytics
    await aiService.updateAnalytics(demoUser.id);
    console.log('Updated analytics');

    console.log(`Successfully populated ${emails.length} sample emails with AI processing!`);
    return emails;
  } catch (error) {
    console.error('Error populating sample data:', error);
    throw error;
  }
}

// Auto-run if called directly
populateSampleData()
  .then(() => {
    console.log('Sample data population completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed to populate sample data:', error);
    process.exit(1);
  });