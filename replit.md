# AI-Powered Communication Assistant

## Overview

This is an AI-powered email management system designed to intelligently handle customer support emails. The application automatically analyzes incoming emails, categorizes them by sentiment and priority, extracts key information, and generates AI-powered responses. It features a modern React dashboard with real-time analytics and comprehensive email management capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack React Query for server state management
- **Routing**: Wouter for client-side routing
- **Charts**: Chart.js for analytics visualization

### Backend Architecture
- **Runtime**: Node.js with Express.js REST API
- **Database ORM**: Drizzle ORM with PostgreSQL (configured for Neon serverless)
- **API Design**: RESTful endpoints with proper error handling and logging middleware
- **File Structure**: Monorepo structure with shared schema between client and server

### Database Design
- **Users Table**: Stores user credentials and email provider configurations
- **Emails Table**: Core email data with priority, sentiment, status, and extracted information
- **AI Responses Table**: Generated responses with confidence scores and edit tracking
- **Analytics Table**: Daily aggregated statistics for dashboard metrics

### AI Integration
- **LLM Provider**: OpenAI GPT-5 for natural language processing tasks
- **Capabilities**: 
  - Sentiment analysis (positive/neutral/negative)
  - Priority classification (urgent/high/normal/low)
  - Information extraction (contact details, requirements)
  - Context-aware response generation with professional tone
- **Processing Pipeline**: Asynchronous email processing with status tracking

### Email Service Integration
- **Multi-Provider Support**: Gmail OAuth, IMAP, and Outlook APIs
- **Email Filtering**: Automatic detection of support-related emails based on subject keywords
- **Real-time Sync**: Scheduled email fetching with conflict resolution

### Authentication & Security
- **Demo Mode**: Currently uses a demo user for development purposes
- **Planned**: OAuth integration for Gmail and Outlook providers
- **Session Management**: Express sessions with PostgreSQL store

## External Dependencies

### Core Infrastructure
- **Database**: PostgreSQL via Neon serverless platform
- **AI Services**: OpenAI API for GPT-5 language model access
- **Email Providers**: 
  - Gmail API with OAuth 2.0
  - Microsoft Graph API for Outlook
  - IMAP protocol for generic email servers

### Development Tools
- **Build System**: Vite with React plugin and TypeScript support
- **Database Management**: Drizzle Kit for schema migrations
- **Runtime Error Handling**: Replit runtime error overlay for development

### Third-Party Libraries
- **Email Processing**: ImapFlow for IMAP connections, Google APIs client
- **Scheduling**: node-cron for automated email synchronization
- **WebSocket Support**: ws library for Neon database connections
- **UI Components**: Comprehensive Radix UI primitive collection
- **Form Handling**: React Hook Form with Zod validation schemas
- **Date Handling**: date-fns for timestamp formatting and manipulation