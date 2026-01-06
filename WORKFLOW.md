# RTGS Assistant - Complete Workflow Documentation

## 📋 Table of Contents
1. [Application Overview](#application-overview)
2. [User Authentication Flow](#user-authentication-flow)
3. [Dashboard Workflow](#dashboard-workflow)
4. [Feature Workflows](#feature-workflows)
5. [Real-Time Updates Flow](#real-time-updates-flow)
6. [Data Flow Architecture](#data-flow-architecture)
7. [API Integration Flow](#api-integration-flow)

---

## 🎯 Application Overview

**RTGS Assistant** is an AI-powered digital personal assistant for government officers that automates:
- 📅 Calendar Management with AI scheduling
- ✅ Task and Instruction Management
- 📄 Document Intelligence and Analysis
- 💬 Secure Messaging
- 📊 Real-Time Dashboard

**Tech Stack:**
- Frontend: React 18 + TypeScript + Vite
- Backend: Insforge OSS (BaaS)
- Database: PostgreSQL (via Insforge)
- Storage: Insforge Storage
- AI: GPT-4o (via Insforge AI)
- Authentication: Insforge Auth

---

## 🔐 User Authentication Flow

### Step-by-Step Authentication

```
1. User visits application
   ↓
2. Check if authenticated (check localStorage token)
   ↓
3a. If NOT authenticated → Redirect to /auth
   │
   ├─ Email/Password Sign Up
   │  ├─ Enter email & password
   │  ├─ Create account via Insforge Auth
   │  └─ Auto-login → Redirect to /dashboard
   │
   ├─ Email/Password Sign In
   │  ├─ Enter credentials
   │  ├─ Authenticate via Insforge Auth
   │  └─ Success → Redirect to /dashboard
   │
   └─ OAuth (Google/GitHub)
      ├─ Click OAuth button
      ├─ Redirect to provider (Google/GitHub)
      ├─ User authorizes
      ├─ Redirect back to /auth
      ├─ Check authentication status
      └─ Success → Redirect to /dashboard

3b. If authenticated → Redirect to /dashboard
```

### Authentication Components:
- **File**: `src/pages/Auth.tsx`
- **Methods**: 
  - `insforgeClient.auth.signUp()`
  - `insforgeClient.auth.signInWithPassword()`
  - `insforgeClient.auth.signInWithOAuth()`
  - `insforgeClient.auth.getCurrentUser()`
- **Token Storage**: Automatically handled by Insforge SDK (localStorage)

---

## 📊 Dashboard Workflow

### Dashboard Load Flow

```
1. User lands on /dashboard
   ↓
2. Check authentication
   ├─ If not authenticated → Redirect to /auth
   └─ If authenticated → Continue
   ↓
3. Load dashboard data (parallel):
   ├─ Fetch meetings (listMeetings)
   ├─ Fetch tasks (listTasks)
   ├─ Fetch documents (listDocuments)
   └─ Fetch messages (listMessages)
   ↓
4. Calculate statistics:
   ├─ Total Documents (count)
   ├─ Upcoming Meetings (filter by status='scheduled' & future date)
   ├─ Open Tasks (filter by status='open' || 'in_progress')
   └─ Recent Messages (count)
   ↓
5. Display dashboard:
   ├─ Stats Cards (4 cards)
   ├─ Quick Actions (4 action buttons)
   └─ Recent Activity Feed (last 5 items)
   ↓
6. Subscribe to real-time updates:
   ├─ Meetings table (2-second polling)
   ├─ Tasks table (2-second polling)
   └─ Documents table (2-second polling)
   ↓
7. Auto-refresh stats when data changes
```

### Dashboard Features:
- **Real-Time Stats**: Updates every 2 seconds
- **Quick Actions**: Direct links to Calendar, Tasks, Chat, Documents
- **Recent Activity**: Shows latest meetings, tasks, documents

---

## 📅 Calendar Management Workflow

### AI-Powered Meeting Scheduling

```
1. User navigates to /dashboard/calendar
   ↓
2. View existing meetings (listMeetings)
   ↓
3. Create new meeting:

   Option A: AI Suggestion
   ├─ Enter meeting title
   ├─ Click "AI Suggest & Create"
   ├─ Call suggestSchedule() with title
   ├─ GPT-4o analyzes and suggests:
   │  ├─ Optimal time (ISO format)
   │  ├─ Meeting title (formatted)
   │  └─ Suggested attendees
   ├─ Auto-create meeting with suggestion
   └─ Display success toast

   Option B: Manual Creation
   ├─ Fill meeting form:
   │  ├─ Title
   │  ├─ Date/Time
   │  ├─ Location
   │  └─ Attendees
   ├─ Click "Schedule Meeting"
   └─ Create meeting via createMeeting()
   ↓
4. Meeting appears in list (real-time update)
   ↓
5. Meeting Management:
   ├─ Complete Meeting → Update status to "completed"
   ├─ Delete Meeting → Remove from database
   └─ View Details → Show in card
```

### Calendar Components:
- **File**: `src/pages/Calendar.tsx`
- **AI Function**: `src/integrations/ai.ts` → `suggestSchedule()`
- **Database**: `meetings` table
- **Real-Time**: Polls `meetings` table every 2 seconds

---

## ✅ Task Management Workflow

### WhatsApp/App Instruction Capture

```
1. User navigates to /dashboard/tasks
   ↓
2. View existing tasks (listTasks)
   ↓
3. Create task from WhatsApp/App:

   Method 1: Paste WhatsApp Message
   ├─ Copy instruction from WhatsApp
   ├─ Paste into textarea
   ├─ Click "Add Task"
   ├─ Verify authentication
   ├─ Create task via createTask():
   │  ├─ source: "whatsapp"
   │  ├─ content: (pasted text)
   │  ├─ status: "open"
   │  └─ priority: "medium"
   └─ Task appears in list (real-time)

   Method 2: Direct Entry
   ├─ Type instruction directly
   ├─ Click "Add Task"
   └─ Same creation flow
   ↓
4. Task Management:
   ├─ Update Status:
   │  ├─ Open → In Progress → Done
   │  └─ Or Cancel
   ├─ Change Priority:
   │  ├─ Low / Medium / High
   └─ Delete Task
   ↓
5. Filter Tasks:
   ├─ All Tasks
   ├─ Open
   ├─ In Progress
   ├─ Done
   └─ Cancelled
```

### Task Components:
- **File**: `src/pages/Tasks.tsx`
- **Database**: `tasks` table
- **Real-Time**: Polls `tasks` table every 2 seconds
- **Fields**: source, content, status, priority, due_at, assigned_to

---

## 💬 Secure Messaging Workflow

### Send Messages and Attachments

```
1. User navigates to /dashboard/chat
   ↓
2. Load messages (listMessages)
   ├─ Filter by user_id or recipient_id
   └─ Display in chronological order
   ↓
3. Send Text Message:
   ├─ Type message in input field
   ├─ Press Enter OR Click "Send"
   ├─ Verify authentication
   ├─ Create message via createMessage():
   │  ├─ content: (message text)
   │  ├─ message_type: "text"
   │  └─ recipient_id: (optional)
   ├─ Clear input
   └─ Message appears instantly (real-time)
   ↓
4. Send File Attachment:
   ├─ Click paperclip (attach) button
   ├─ Select file (image/document)
   ├─ Verify authentication
   ├─ Upload to storage:
   │  ├─ Images → 'chat-attachments' bucket
   │  └─ Documents → 'documents' bucket
   ├─ Get storage URL
   ├─ Create message with attachment:
   │  ├─ content: (file name)
   │  ├─ attachment_url: (storage URL)
   │  ├─ attachment_type: (MIME type)
   │  └─ message_type: "image" or "document"
   └─ Message with attachment appears
   ↓
5. View Messages:
   ├─ Own messages: Right-aligned, blue background
   ├─ Other messages: Left-aligned, gray background
   ├─ Images: Display inline
   ├─ Documents: Download link
   └─ Timestamp: Display time
```

### Chat Components:
- **File**: `src/pages/Chat.tsx`
- **Database**: `messages` table
- **Storage**: `chat-attachments` bucket (images), `documents` bucket (files)
- **Real-Time**: Polls `messages` table every 2 seconds

---

## 📄 Document Intelligence Workflow

### Upload and AI Analysis

```
1. User navigates to /dashboard/documents
   ↓
2. View existing documents (listDocuments)
   ↓
3. Upload Document:
   ├─ Click "Choose File"
   ├─ Select file (.pdf, .doc, .docx, .txt, .xls, .xlsx)
   ├─ Verify authentication
   ├─ Upload to storage:
   │  ├─ Bucket: 'documents'
   │  ├─ File name: {timestamp}-{original-name}
   │  └─ Get storage URL and key
   ├─ Create document record:
   │  ├─ name: (file name)
   │  ├─ storage_url: (upload URL)
   │  ├─ storage_key: (storage key)
   │  ├─ file_type: (MIME type)
   │  ├─ file_size: (bytes)
   │  └─ status: "uploaded"
   └─ Document appears in list
   ↓
4. AI Analysis (Auto or Manual):
   ├─ If PDF/text file → Auto-analyze
   └─ Or click "Analyze" button
   ↓
5. Analysis Process:
   ├─ Update status: "analyzing"
   ├─ Extract text content (simulated for PoC)
   ├─ Call analyzeDocument() with text:
   │  ├─ GPT-4o analyzes content
   │  ├─ Returns:
   │  │  ├─ summary: (document summary)
   │  │  ├─ suggestedActions: (array of actions)
   │  │  ├─ priority: ("low" | "medium" | "high")
   │  │  └─ routeTo: (department name)
   ├─ Update document:
   │  ├─ status: "analyzed"
   │  ├─ analysis: (JSON object)
   │  ├─ routed_to: (department)
   │  └─ tags: (suggested actions)
   └─ Display analysis results
   ↓
6. View Document:
   ├─ Summary
   ├─ Suggested Actions (bulleted list)
   ├─ Priority Badge
   ├─ Routing Information
   └─ File Metadata (type, size, date)
```

### Document Components:
- **File**: `src/pages/Documents.tsx`
- **AI Function**: `src/integrations/ai.ts` → `analyzeDocument()`
- **Database**: `documents` table
- **Storage**: `documents` bucket
- **Real-Time**: Polls `documents` table every 2 seconds

---

## 🔄 Real-Time Updates Flow

### Polling-Based Real-Time System

```
1. Component mounts (e.g., Dashboard, Calendar, Tasks, Chat, Documents)
   ↓
2. Initial data fetch:
   ├─ Call list function (listMeetings, listTasks, etc.)
   └─ Display data
   ↓
3. Subscribe to table changes:
   ├─ Call subscribeToTable(tableName, callback)
   ├─ Setup polling interval (2 seconds)
   ├─ On each poll:
   │  ├─ Fetch latest data from table
   │  ├─ Create hash of data (JSON.stringify)
   │  ├─ Compare with last hash
   │  ├─ If different → Call callback with new data
   │  └─ Update last hash
   └─ Continue polling
   ↓
4. Data changes detected:
   ├─ Callback receives new data
   ├─ Update component state
   └─ UI re-renders with new data
   ↓
5. Component unmounts:
   ├─ Clear polling interval
   └─ Cleanup subscription
```

### Real-Time Implementation:
- **File**: `src/integrations/insforge.ts` → `subscribeToTable()`
- **Polling Interval**: 2000ms (2 seconds)
- **Hash Comparison**: Prevents unnecessary re-renders
- **Tables Monitored**: meetings, tasks, documents, messages

### Real-Time Features:
- ✅ Dashboard stats update automatically
- ✅ New meetings appear instantly
- ✅ Task status changes reflect immediately
- ✅ Messages sync across tabs
- ✅ Document analysis status updates live

---

## 🗄️ Data Flow Architecture

### Complete Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Dashboard│  │ Calendar │  │  Tasks   │  │   Chat   │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
│       │             │              │              │         │
│       └─────────────┴──────────────┴──────────────┘         │
│                         │                                    │
│                         ▼                                    │
│              ┌─────────────────────┐                        │
│              │  insforge.ts        │                        │
│              │  (Integration Layer)│                        │
│              └──────────┬───────────┘                        │
└─────────────────────────┼────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              Insforge SDK (createClient)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │   Auth   │  │ Database│  │ Storage  │  │    AI    │     │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘     │
└───────┼─────────────┼──────────────┼─────────────┼───────────┘
        │             │              │             │
        ▼             ▼              ▼             ▼
┌──────────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│  PostgreSQL  │ │  S3-like │ │  GPT-4o  │ │   JWT    │
│   Database   │ │  Storage │ │    API   │ │  Tokens  │
└──────────────┘ └──────────┘ └──────────┘ └──────────┘
```

### Data Storage:
- **Users**: `users` table (managed by Insforge Auth)
- **Meetings**: `meetings` table
- **Tasks**: `tasks` table
- **Documents**: `documents` table
- **Messages**: `messages` table
- **Files**: Insforge Storage buckets (`documents`, `chat-attachments`)

---

## 🔌 API Integration Flow

### Insforge Client Usage

```typescript
// 1. Initialize Client
import { insforgeClient } from '@/integrations/insforge';

// 2. Authentication
const { data, error } = await insforgeClient.auth.getCurrentUser();
const { data } = await insforgeClient.auth.signInWithPassword({ email, password });
const { data } = await insforgeClient.auth.signInWithOAuth({ provider: 'google' });

// 3. Database Operations
const { data } = await insforgeClient.database
  .from('meetings')
  .select('*')
  .eq('user_id', userId);

const { data } = await insforgeClient.database
  .from('tasks')
  .insert([{ content, status: 'open' }])
  .select();

// 4. Storage Operations
const { data, error } = await insforgeClient.storage
  .from('documents')
  .upload(fileName, file);

// 5. AI Operations
const completion = await insforgeClient.ai.chat.completions.create({
  model: 'openai/gpt-4o',
  messages: [...]
});
```

---

## 🚀 Complete User Journey

### New User Flow

```
1. Landing Page (/)
   ├─ View features and benefits
   └─ Click "Get Started" → /auth

2. Authentication (/auth)
   ├─ Sign up with email/password OR
   ├─ Sign in with Google/GitHub OR
   └─ Sign in with existing credentials
   ↓
3. Dashboard (/dashboard)
   ├─ View stats (documents, meetings, tasks, messages)
   ├─ See quick actions
   ├─ Check recent activity
   └─ Navigate to features
   ↓
4. Explore Features:
   ├─ Calendar: Schedule meetings with AI
   ├─ Tasks: Create tasks from WhatsApp
   ├─ Chat: Send secure messages
   └─ Documents: Upload and analyze documents
   ↓
5. Real-Time Updates:
   ├─ All changes reflect automatically
   ├─ Works across browser tabs
   └─ No manual refresh needed
```

---

## 📱 Mobile-First Workflow

### Responsive Design Flow

```
Desktop (>1024px):
├─ Sidebar always visible
├─ Grid layouts (3-4 columns)
└─ Wide forms and cards

Tablet (640px-1024px):
├─ Collapsible sidebar
├─ Grid layouts (2 columns)
└─ Medium-sized forms

Mobile (<640px):
├─ Hamburger menu
├─ Stacked layouts (1 column)
├─ Full-width buttons
└─ Touch-friendly UI (44px+ targets)
```

---

## 🔒 Security Flow

### Authentication & Authorization

```
1. User Action (Create/Update/Delete)
   ↓
2. Check Authentication:
   ├─ Get current user from localStorage token
   ├─ Verify token with Insforge Auth
   └─ If invalid → Redirect to /auth
   ↓
3. Row Level Security (RLS):
   ├─ Database enforces user_id filtering
   ├─ Users can only see/modify their own data
   └─ Storage buckets are private per user
   ↓
4. Execute Operation:
   ├─ Include user_id in queries
   ├─ Validate input data
   └─ Perform CRUD operation
   ↓
5. Success/Error Handling:
   ├─ Show toast notification
   └─ Update UI accordingly
```

---

## 🎯 Key Workflow Points

### 1. **Authentication First**
- Every protected route checks authentication
- Session tokens stored automatically
- OAuth handled seamlessly

### 2. **Real-Time Updates**
- 2-second polling interval
- Hash-based change detection
- Automatic UI updates

### 3. **AI Integration**
- GPT-4o for document analysis
- GPT-4o for meeting scheduling
- Structured JSON responses

### 4. **Error Handling**
- Try-catch blocks everywhere
- User-friendly error messages
- Console logging for debugging

### 5. **Mobile Responsive**
- Breakpoints: sm (640px), md (768px), lg (1024px)
- Flexible layouts
- Touch-friendly interactions

---

## 📝 File Structure Workflow

```
src/
├── pages/
│   ├── Index.tsx          → Landing page
│   ├── Auth.tsx           → Authentication
│   ├── Dashboard.tsx       → Main dashboard
│   ├── Calendar.tsx        → Meeting management
│   ├── Tasks.tsx          → Task management
│   ├── Chat.tsx           → Secure messaging
│   └── Documents.tsx      → Document intelligence
│
├── integrations/
│   ├── insforge.ts        → Insforge client & CRUD functions
│   └── ai.ts              → AI functions (GPT-4o)
│
├── components/
│   ├── DashboardLayout.tsx → Layout wrapper
│   └── ui/                → shadcn-ui components
│
└── hooks/
    └── use-toast.ts       → Toast notifications
```

---

## 🎬 Quick Start Workflow

```bash
# 1. Install dependencies
npm install

# 2. Set environment variables
# Create .env file:
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app

# 3. Start development server
npm run dev

# 4. Open browser
# Navigate to http://localhost:8080

# 5. Sign up/Sign in
# Create account or use OAuth

# 6. Start using features
# - Schedule meetings
# - Create tasks
# - Send messages
# - Upload documents
```

---

## ✅ Workflow Checklist

- [x] Authentication flow (Email/Password + OAuth)
- [x] Dashboard with real-time stats
- [x] Calendar with AI scheduling
- [x] Task management with WhatsApp integration
- [x] Secure messaging with file attachments
- [x] Document upload and AI analysis
- [x] Real-time updates (2-second polling)
- [x] Mobile-responsive design
- [x] Error handling and validation
- [x] Storage integration
- [x] AI integration (GPT-4o)

---

**Status**: ✅ All workflows implemented and working!

For detailed API documentation, see `README.md`
For testing instructions, see `TEST_AUTOMATION.md`

