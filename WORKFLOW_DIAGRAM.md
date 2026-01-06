# RTGS Assistant - Visual Workflow Diagrams

## 🔄 Application Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      USER ENTERS APP                        │
│                      (Landing Page)                         │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
         ┌───────────────────────┐
         │   Is Authenticated?   │
         └───────┬───────────────┘
                 │
        ┌────────┴────────┐
        │                 │
       NO                 YES
        │                 │
        ▼                 ▼
   ┌─────────┐      ┌──────────────┐
   │  /auth  │      │  /dashboard  │
   │  Page   │      │    Page      │
   └────┬────┘      └──────┬───────┘
        │                  │
        │                  ├───► Calendar (/dashboard/calendar)
        │                  ├───► Tasks (/dashboard/tasks)
        │                  ├───► Chat (/dashboard/chat)
        │                  └───► Documents (/dashboard/documents)
        │
        ▼
   ┌──────────────────────┐
   │  Sign Up/Sign In     │
   │  (Email/OAuth)       │
   └──────────┬───────────┘
              │
              ▼
         ┌──────────┐
         │  Token   │
         │  Stored  │
         └────┬─────┘
              │
              ▼
        ┌──────────────┐
        │  /dashboard  │
        └──────────────┘
```

---

## 📅 Calendar Feature Workflow

```
┌─────────────────────────────────────────────────────────────┐
│                    Calendar Page                             │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐ ┌──────────┐ ┌──────────┐
   │  View    │ │   AI     │ │  Manual  │
   │ Meetings │ │ Suggest  │ │  Create  │
   └────┬─────┘ └────┬─────┘ └────┬─────┘
        │            │            │
        │            ▼            │
        │    ┌──────────────┐    │
        │    │ GPT-4o       │    │
        │    │ Analyzes     │    │
        │    │ Title &      │    │
        │    │ Suggests Time│    │
        │    └──────┬───────┘    │
        │           │            │
        └───────────┼────────────┘
                    │
                    ▼
            ┌───────────────┐
            │ Create Meeting│
            │ (Database)    │
            └───────┬───────┘
                    │
                    ▼
            ┌───────────────┐
            │ Real-Time     │
            │ Update (2s)   │
            └───────┬───────┘
                    │
                    ▼
            ┌───────────────┐
            │ Display in    │
            │ List          │
            └───────────────┘
```

---

## ✅ Task Management Workflow

```
┌─────────────────────────────────────────────────────────────┐
│                      Tasks Page                             │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐ ┌──────────┐ ┌──────────┐
   │  View   │ │ Paste    │ │  Manual  │
   │  Tasks  │ │ WhatsApp │ │  Entry   │
   └────┬────┘ └────┬─────┘ └────┬─────┘
        │            │            │
        │            ▼            │
        │    ┌──────────────┐    │
        │    │ Textarea     │    │
        │    │ (Multi-line) │    │
        │    └──────┬───────┘    │
        │           │            │
        └───────────┼────────────┘
                    │
                    ▼
            ┌───────────────┐
            │ Create Task   │
            │ source:       │
            │ "whatsapp"    │
            └───────┬───────┘
                    │
                    ▼
            ┌───────────────┐
            │ Real-Time     │
            │ Update (2s)   │
            └───────┬───────┘
                    │
                    ▼
            ┌───────────────┐
            │ Display in    │
            │ List with     │
            │ Status/Priority│
            └───────────────┘
```

---

## 💬 Chat Feature Workflow

```
┌─────────────────────────────────────────────────────────────┐
│                      Chat Page                              │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐ ┌──────────┐ ┌──────────┐
   │  View   │ │   Send   │ │  Attach  │
   │Messages │ │   Text   │ │   File   │
   └────┬────┘ └────┬─────┘ └────┬─────┘
        │            │            │
        │            │            ▼
        │            │    ┌──────────────┐
        │            │    │ Upload to    │
        │            │    │ Storage      │
        │            │    └──────┬───────┘
        │            │           │
        │            └───────────┼─────────┐
        │                        │         │
        │                        ▼         │
        │                ┌──────────────┐  │
        │                │ Create       │  │
        │                │ Message      │  │
        │                └──────┬───────┘  │
        │                       │          │
        └───────────────────────┼──────────┘
                                │
                                ▼
                        ┌───────────────┐
                        │ Real-Time     │
                        │ Update (2s)   │
                        └───────┬───────┘
                                │
                                ▼
                        ┌───────────────┐
                        │ Display       │
                        │ Message Bubble│
                        │ (Own/Other)   │
                        └───────────────┘
```

---

## 📄 Document Intelligence Workflow

```
┌─────────────────────────────────────────────────────────────┐
│                  Documents Page                             │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐ ┌──────────┐ ┌──────────┐
   │  View   │ │  Upload  │ │  Analyze  │
   │Documents│ │ Document │ │  (AI)     │
   └────┬────┘ └────┬─────┘ └────┬─────┘
        │            │            │
        │            ▼            │
        │    ┌──────────────┐    │
        │    │ Choose File  │    │
        │    │ (.pdf, .doc) │    │
        │    └──────┬───────┘    │
        │           │            │
        │           ▼            │
        │    ┌──────────────┐    │
        │    │ Upload to    │    │
        │    │ Storage      │    │
        │    └──────┬───────┘    │
        │           │            │
        │           ▼            │
        │    ┌──────────────┐    │
        │    │ Create Record│    │
        │    │ status:       │    │
        │    │ "uploaded"    │    │
        │    └──────┬───────┘    │
        │           │            │
        │           ▼            │
        │    ┌──────────────┐    │
        │    │ Auto-Analyze │    │
        │    │ (if PDF/text)│    │
        │    └──────┬───────┘    │
        │           │            │
        └───────────┼────────────┘
                    │
                    ▼
            ┌───────────────┐
            │ GPT-4o        │
            │ Analyzes      │
            │ Document      │
            └───────┬───────┘
                    │
                    ▼
            ┌───────────────┐
            │ Update Record │
            │ - summary     │
            │ - actions     │
            │ - priority    │
            │ - routeTo     │
            └───────┬───────┘
                    │
                    ▼
            ┌───────────────┐
            │ Display       │
            │ Analysis      │
            │ Results       │
            └───────────────┘
```

---

## 🔄 Real-Time Updates Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Component Mounts                          │
│              (Dashboard/Calendar/Tasks/etc)                  │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
            ┌─────────────────┐
            │ Initial Load     │
            │ (listMeetings/   │
            │  listTasks/etc)  │
            └────────┬─────────┘
                     │
                     ▼
            ┌─────────────────┐
            │ Display Data     │
            └────────┬─────────┘
                     │
                     ▼
            ┌─────────────────┐
            │ Subscribe to    │
            │ Table Changes   │
            │ (subscribeToTable)│
            └────────┬─────────┘
                     │
                     ▼
            ┌─────────────────┐
            │ Start Polling   │
            │ (2 seconds)     │
            └────────┬─────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐ ┌──────────┐ ┌──────────┐
   │  Poll   │ │  Hash    │ │  Update  │
   │  Data   │ │ Compare  │ │  UI      │
   └────┬────┘ └────┬─────┘ └────┬─────┘
        │            │            │
        │            │            │
        └────────────┼────────────┘
                     │
                     ▼
            ┌─────────────────┐
            │ Continue        │
            │ Polling         │
            └─────────────────┘
```

---

## 🔐 Authentication Flow

```
┌─────────────────────────────────────────────────────────────┐
│                      User Action                            │
│          (Access Protected Route/Feature)                  │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
            ┌─────────────────┐
            │ Check Token     │
            │ (localStorage)  │
            └────────┬────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
       NO            │           YES
        │            │            │
        ▼            │            ▼
   ┌─────────┐      │      ┌──────────┐
   │Redirect │      │      │ Verify   │
   │to /auth │      │      │ Token    │
   └────┬────┘      │      └────┬─────┘
        │           │           │
        │           │      ┌─────┴─────┐
        │           │      │           │
        │           │    Valid      Invalid
        │           │      │           │
        │           │      ▼           ▼
        │           │ ┌─────────┐ ┌─────────┐
        │           │ │Allow    │ │Redirect │
        │           │ │Access   │ │to /auth │
        │           │ └─────────┘ └─────────┘
        │           │
        ▼           ▼
   ┌──────────────────────┐
   │  Sign Up/Sign In     │
   │  - Email/Password    │
   │  - Google OAuth      │
   │  - GitHub OAuth      │
   └──────────┬───────────┘
              │
              ▼
         ┌──────────┐
         │  Token   │
         │  Stored  │
         └────┬─────┘
              │
              ▼
        ┌──────────────┐
        │  Access      │
        │  Granted     │
        └──────────────┘
```

---

## 📊 Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                         │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ Dashboard│  │ Calendar │  │  Tasks   │  │   Chat   │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘  │
│       │             │              │              │         │
│       └─────────────┴──────────────┴──────────────┘         │
│                         │                                    │
│                         ▼                                    │
│              ┌─────────────────────┐                        │
│              │  insforge.ts        │                        │
│              │  (Integration Layer)│                        │
│              │                     │                        │
│              │  - createMeeting()  │                        │
│              │  - listTasks()      │                        │
│              │  - createMessage()  │                        │
│              │  - subscribeToTable()│                       │
│              └──────────┬───────────┘                        │
└─────────────────────────┼────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              Insforge SDK Client                              │
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │   Auth   │  │ Database │  │ Storage  │  │    AI    │   │
│  │          │  │          │  │          │  │          │   │
│  │ getCurrent│ │  .from() │  │  .from() │  │ .chat.   │   │
│  │ User()    │ │  .select()│ │  .upload()│ │completions│   │
│  │ signIn()  │ │  .insert()│ │          │ │  .create()│   │
│  │ signUp()  │ │  .update()│ │          │ │          │   │
│  └────┬─────┘ │  .delete()│ │          │ └────┬─────┘   │
│       │       └────┬─────┘ └────┬─────┘      │          │
└───────┼───────────┼─────────────┼─────────────┼──────────┘
        │           │             │             │
        ▼           ▼             ▼             ▼
┌──────────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│  PostgreSQL  │ │  S3-like │ │  GPT-4o  │ │   JWT    │
│   Database   │ │  Storage │ │    API   │ │  Tokens  │
│              │ │          │ │          │ │          │
│  - users     │ │ documents│ │ Analyzes │ │ Stored in│
│  - meetings  │ │ chat-    │ │ documents│ │localStorage│
│  - tasks     │ │attach-   │ │ Suggests │ │          │
│  - documents │ │ ments     │ │ schedule │ │          │
│  - messages  │ │          │ │          │ │          │
└──────────────┘ └──────────┘ └──────────┘ └──────────┘
```

---

## 🎯 Complete Feature Interaction Flow

```
                    ┌──────────────┐
                    │   Dashboard  │
                    │  (Overview)  │
                    └──────┬───────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Calendar   │  │    Tasks     │  │     Chat     │
│              │  │              │  │              │
│ • AI Suggest │  │ • WhatsApp   │  │ • Send Msg   │
│ • Create     │  │ • Create     │  │ • Attach File│
│ • Complete   │  │ • Update     │  │ • Real-time  │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                  │
       └─────────────────┼──────────────────┘
                         │
                         ▼
                 ┌──────────────┐
                 │  Documents    │
                 │               │
                 │ • Upload      │
                 │ • AI Analyze  │
                 │ • Route       │
                 └──────┬───────┘
                        │
                        ▼
                 ┌──────────────┐
                 │ Real-Time     │
                 │ Updates       │
                 │ (2s polling)  │
                 └──────┬───────┘
                        │
                        ▼
                 ┌──────────────┐
                 │  Dashboard    │
                 │  Stats Update │
                 └──────────────┘
```

---

## 📱 Mobile Responsive Flow

```
Desktop (>1024px)          Tablet (640-1024px)         Mobile (<640px)
─────────────────          ───────────────────         ────────────────

┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│   Sidebar    │          │   Sidebar    │          │  [☰] Menu   │
│   Always     │          │  Collapsible │          │              │
│   Visible    │          │              │          │              │
└──────┬───────┘          └──────┬───────┘          └──────┬───────┘
       │                         │                         │
       │                         │                         │
┌──────▼───────┐          ┌──────▼───────┐          ┌──────▼───────┐
│   Main       │          │   Main       │          │   Main       │
│   Content    │          │   Content    │          │   Content    │
│              │          │              │          │              │
│ ┌───┐ ┌───┐ │          │ ┌───┐ ┌───┐ │          │ ┌───────────┐ │
│ │ 1 │ │ 2 │ │          │ │ 1 │ │ 2 │ │          │ │     1     │ │
│ └───┘ └───┘ │          │ └───┘ └───┘ │          │ └───────────┘ │
│ ┌───┐ ┌───┐ │          │ ┌───┐ ┌───┐ │          │ ┌───────────┐ │
│ │ 3 │ │ 4 │ │          │ │ 3 │ │ 4 │ │          │ │     2     │ │
│ └───┘ └───┘ │          │ └───┘ └───┘ │          │ └───────────┘ │
│              │          │              │          │ ┌───────────┐ │
│  3-4 cols    │          │  2 cols      │          │ │     3     │ │
└──────────────┘          └──────────────┘          │ └───────────┘ │
                                                    │ ┌───────────┐ │
                                                    │ │     4     │ │
                                                    │ └───────────┘ │
                                                    │              │
                                                    │  1 col stack │
                                                    └──────────────┘
```

---

## 🔄 Request-Response Flow

```
User Action
    │
    ▼
┌─────────────────┐
│  React Component│
│  (UI Event)     │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Integration    │
│  Function       │
│  (insforge.ts)  │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Insforge SDK   │
│  (API Call)     │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Insforge Backend│
│  (Server)        │
└────────┬─────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌────────┐
│Database│ │Storage │
│        │ │        │
└───┬────┘ └───┬────┘
    │          │
    └────┬─────┘
         │
         ▼
┌─────────────────┐
│  Response Data  │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Update State   │
│  (React)        │
└────────┬─────────┘
         │
         ▼
┌─────────────────┐
│  Re-render UI   │
└─────────────────┘
```

---

## ✅ Quick Reference Workflow

### Creating a Meeting:
1. Navigate to `/dashboard/calendar`
2. Enter meeting title
3. Click "AI Suggest & Create" OR fill form manually
4. Meeting created → Appears in list (real-time)

### Creating a Task:
1. Navigate to `/dashboard/tasks`
2. Paste WhatsApp message OR type instruction
3. Click "Add Task"
4. Task created → Appears in list (real-time)

### Sending a Message:
1. Navigate to `/dashboard/chat`
2. Type message OR attach file
3. Press Enter OR click "Send"
4. Message sent → Appears in chat (real-time)

### Uploading Document:
1. Navigate to `/dashboard/documents`
2. Click "Choose File"
3. Select document
4. Document uploaded → Auto-analyzed (if PDF/text)
5. Analysis results displayed

---

**For detailed workflows, see `WORKFLOW.md`**

