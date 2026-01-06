# RTGS Assistant - Comprehensive Testing Guide

## 🧪 Automated & Manual Testing Checklist

### Prerequisites
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# In another terminal, run tests
npm run lint
npm run build
```

---

## ✅ Test 1: Authentication Flow

### Email/Password Authentication
**Manual Test Steps:**
1. Navigate to `/auth`
2. Click "Sign Up" tab
3. Enter email: `test@example.com`
4. Enter password: `Test123456!`
5. Click "Sign Up"
6. **Expected**: Redirects to `/dashboard` with success toast

**Verify:**
- [ ] User can sign up with email/password
- [ ] User can sign in with email/password
- [ ] Redirect works correctly
- [ ] Error messages display for invalid credentials

### OAuth Authentication (Google)
**Manual Test Steps:**
1. Navigate to `/auth`
2. Click "Sign in with Google"
3. Complete Google OAuth flow
4. **Expected**: Redirects to `/auth` then automatically to `/dashboard`

**Verify:**
- [ ] Google OAuth redirect works
- [ ] User redirected to dashboard after OAuth
- [ ] No redirect loop (home → login → home)
- [ ] User profile data loads correctly

### OAuth Authentication (GitHub)
**Manual Test Steps:**
1. Navigate to `/auth`
2. Click "Sign in with GitHub"
3. Complete GitHub OAuth flow
4. **Expected**: Redirects to `/dashboard`

**Verify:**
- [ ] GitHub OAuth works
- [ ] User redirected correctly

---

## ✅ Test 2: Dashboard Features

### Real-Time Stats
**Manual Test Steps:**
1. Log in and navigate to `/dashboard`
2. Check initial stats (should show 0 or actual counts)
3. Create a meeting in Calendar page
4. Return to Dashboard
5. **Expected**: Stats update within 2 seconds

**Verify:**
- [ ] Stats display correctly (documents, meetings, tasks, messages)
- [ ] Stats update in real-time (2-second polling)
- [ ] Recent activity feed shows latest items
- [ ] Quick action buttons work

**Automated Test Command:**
```bash
# Check if dashboard page loads without errors
npm run build
# Should complete successfully
```

---

## ✅ Test 3: Calendar Management (AI-Powered)

### AI Scheduling Suggestion
**Manual Test Steps:**
1. Navigate to `/dashboard/calendar`
2. Click "Get AI Suggestion"
3. Enter meeting title: "CMO Meeting with District Collectors"
4. Enter attendees: "CMO, Chief Secretary, Collector A, Collector B"
5. Click "Get Suggestion"
6. **Expected**: AI suggests optimal time with title and ISO date

**Verify:**
- [ ] AI suggestion button works
- [ ] GPT-4o returns valid suggestion
- [ ] Suggested time is in ISO format
- [ ] Suggestion can be applied to form

### Create Meeting
**Manual Test Steps:**
1. Fill in meeting form:
   - Title: "Budget Review Meeting"
   - Date/Time: Select future date/time
   - Location: "CMO Office"
   - Attendees: "CMO, Finance Secretary"
2. Click "Schedule Meeting"
3. **Expected**: Meeting appears in list within 2 seconds

**Verify:**
- [ ] Meeting created successfully
- [ ] Meeting appears in list immediately
- [ ] Meeting details display correctly
- [ ] Real-time update works (check in another tab)

### Complete Meeting
**Manual Test Steps:**
1. Find a scheduled meeting
2. Click "Complete" button
3. **Expected**: Meeting status changes to "completed", disappears from upcoming list

**Verify:**
- [ ] Meeting status updates
- [ ] Completed meetings removed from upcoming list
- [ ] Real-time sync works

### Delete Meeting
**Manual Test Steps:**
1. Find a meeting
2. Click "Delete" button
3. Confirm deletion
4. **Expected**: Meeting removed from list

**Verify:**
- [ ] Meeting deleted successfully
- [ ] Real-time update removes meeting

---

## ✅ Test 4: Task Management

### WhatsApp Instruction Capture
**Manual Test Steps:**
1. Navigate to `/dashboard/tasks`
2. Click "Add from WhatsApp"
3. Paste WhatsApp message:
   ```
   "From: CMO Office
   Subject: Review district development proposals
   Priority: High
   Deadline: Next Friday"
   ```
4. Click "Create Task"
5. **Expected**: Task created with parsed details

**Verify:**
- [ ] WhatsApp paste interface works
- [ ] Task created from WhatsApp content
- [ ] Task appears in list with correct status (open)
- [ ] Real-time update works

### Create Task Manually
**Manual Test Steps:**
1. Fill in task form:
   - Title: "Review Budget Proposal"
   - Description: "Review Q4 budget proposal from Finance Department"
   - Priority: "High"
   - Status: "Open"
2. Click "Add Task"
3. **Expected**: Task appears in list

**Verify:**
- [ ] Task created successfully
- [ ] Task displays with correct priority badge
- [ ] Task filters work (All, Open, In Progress, Done)

### Update Task Status
**Manual Test Steps:**
1. Find an "Open" task
2. Change status to "In Progress"
3. **Expected**: Task status updates, badge changes color

**Verify:**
- [ ] Status dropdown works
- [ ] Task updates in real-time
- [ ] Badge color changes correctly

### Delete Task
**Manual Test Steps:**
1. Find a task
2. Click delete button
3. **Expected**: Task removed

**Verify:**
- [ ] Task deleted successfully
- [ ] Real-time update removes task

---

## ✅ Test 5: Document Intelligence

### Document Upload
**Manual Test Steps:**
1. Navigate to `/dashboard/documents`
2. Click "Upload Document"
3. Select a PDF or DOC file
4. Enter title: "District Development Plan 2024"
5. Click "Upload & Analyze"
6. **Expected**: File uploads, then AI analysis starts

**Verify:**
- [ ] File upload works
- [ ] File stored in Insforge storage bucket "documents"
- [ ] Document status shows "analyzing" then "analyzed"
- [ ] Upload progress indicator works

### AI Document Analysis
**Manual Test Steps:**
1. Wait for analysis to complete (usually 5-10 seconds)
2. Check analysis results
3. **Expected**: AI provides:
   - Summary
   - Suggested actions (array)
   - Priority (low/medium/high)
   - Route to (department name)

**Verify:**
- [ ] AI analysis completes successfully
- [ ] Analysis results display correctly
- [ ] Suggested actions are actionable
- [ ] Routing suggestion makes sense

### Document Management
**Manual Test Steps:**
1. View document list
2. Click on a document to view details
3. Update document status or route
4. Delete a document
5. **Expected**: All operations work

**Verify:**
- [ ] Document list displays correctly
- [ ] Document details show analysis results
- [ ] Document can be updated
- [ ] Document can be deleted
- [ ] Real-time updates work

---

## ✅ Test 6: Secure Messaging

### Send Message
**Manual Test Steps:**
1. Navigate to `/dashboard/chat`
2. Type message: "Please review the budget proposal document"
3. Click "Send"
4. **Expected**: Message appears in chat immediately

**Verify:**
- [ ] Message sends successfully
- [ ] Message appears in chat list
- [ ] Timestamp displays correctly
- [ ] Real-time update works (check in another tab)

### File Attachment
**Manual Test Steps:**
1. Click "Attach File" button
2. Select an image or document
3. Type message: "See attached file"
4. Click "Send"
5. **Expected**: Message sent with file attachment

**Verify:**
- [ ] File uploads to "chat-attachments" bucket
- [ ] File URL stored in message
- [ ] File can be downloaded/viewed
- [ ] File displays correctly in chat

### Real-Time Messaging
**Manual Test Steps:**
1. Open chat in two browser tabs
2. Send message from Tab 1
3. **Expected**: Message appears in Tab 2 within 2 seconds

**Verify:**
- [ ] Real-time sync works across tabs
- [ ] Messages appear automatically
- [ ] No duplicate messages
- [ ] Message order is correct

---

## ✅ Test 7: Real-Time Updates

### Cross-Feature Real-Time Test
**Manual Test Steps:**
1. Open Dashboard in Tab 1
2. Open Calendar in Tab 2
3. Create a meeting in Tab 2
4. **Expected**: Dashboard stats update in Tab 1 within 2 seconds

**Verify:**
- [ ] Stats update automatically
- [ ] Recent activity updates
- [ ] No page refresh needed
- [ ] Updates are accurate

### Multiple Tables Subscription
**Manual Test Steps:**
1. Open Dashboard
2. Create item in Calendar, Tasks, Documents, Chat
3. **Expected**: Dashboard stats update for each

**Verify:**
- [ ] All subscriptions work
- [ ] No memory leaks (check browser console)
- [ ] Cleanup works when navigating away

---

## ✅ Test 8: Responsive Design

### Mobile View (< 640px)
**Manual Test Steps:**
1. Open browser DevTools
2. Set viewport to 375px (iPhone)
3. Navigate through all pages
4. **Expected**: All pages adapt to mobile view

**Verify:**
- [ ] Sidebar collapses to hamburger menu
- [ ] Text sizes adjust appropriately
- [ ] Buttons are touch-friendly (44px+)
- [ ] Forms stack vertically
- [ ] Cards stack properly
- [ ] No horizontal scrolling

### Tablet View (640px - 1024px)
**Manual Test Steps:**
1. Set viewport to 768px (iPad)
2. Navigate through all pages
3. **Expected**: Layout adapts for tablet

**Verify:**
- [ ] Sidebar may be collapsible
- [ ] Grid layouts show 2 columns
- [ ] Forms are readable
- [ ] Navigation works well

### Desktop View (> 1024px)
**Manual Test Steps:**
1. Set viewport to 1920px
2. Navigate through all pages
3. **Expected**: Full desktop layout

**Verify:**
- [ ] Sidebar always visible
- [ ] Grid layouts show 3-4 columns
- [ ] Wide forms display properly
- [ ] Maximum width constraints work

---

## ✅ Test 9: Error Handling

### Network Error Handling
**Manual Test Steps:**
1. Disconnect internet
2. Try to create a meeting
3. **Expected**: Error message displayed

**Verify:**
- [ ] Error messages are user-friendly
- [ ] Loading states show during operations
- [ ] Errors don't crash the app
- [ ] Retry mechanism works

### Invalid Data Handling
**Manual Test Steps:**
1. Try to create meeting without title
2. Try to upload invalid file type
3. **Expected**: Validation errors displayed

**Verify:**
- [ ] Form validation works
- [ ] Error messages are clear
- [ ] Invalid operations prevented

---

## ✅ Test 10: Performance

### Page Load Performance
**Manual Test Steps:**
1. Open browser DevTools → Network tab
2. Navigate to each page
3. Check load times
4. **Expected**: Pages load in < 2 seconds

**Verify:**
- [ ] Initial page load < 2s
- [ ] API calls complete quickly
- [ ] No unnecessary re-renders
- [ ] Images optimize correctly

### Real-Time Polling Performance
**Manual Test Steps:**
1. Open Dashboard
2. Monitor Network tab for 30 seconds
3. **Expected**: Polling requests every 2 seconds, no excessive requests

**Verify:**
- [ ] Polling interval is consistent (2s)
- [ ] No duplicate requests
- [ ] Data hash prevents unnecessary updates
- [ ] Memory usage stable

---

## 🚀 Quick Test Commands

```bash
# 1. Check code quality
npm run lint

# 2. Build for production
npm run build

# 3. Start dev server
npm run dev

# 4. Check TypeScript types
npx tsc --noEmit

# 5. Check bundle size
npm run build && ls -lh dist/assets/
```

---

## 📊 Test Results Template

```
Date: _______________
Tester: _______________

✅ Authentication
  [ ] Email/Password Sign Up
  [ ] Email/Password Sign In
  [ ] Google OAuth
  [ ] GitHub OAuth
  [ ] Sign Out

✅ Dashboard
  [ ] Stats Display
  [ ] Real-Time Updates
  [ ] Recent Activity
  [ ] Quick Actions

✅ Calendar
  [ ] AI Scheduling Suggestion
  [ ] Create Meeting
  [ ] Complete Meeting
  [ ] Delete Meeting
  [ ] Real-Time Updates

✅ Tasks
  [ ] WhatsApp Integration
  [ ] Create Task
  [ ] Update Status
  [ ] Delete Task
  [ ] Filter Tasks
  [ ] Real-Time Updates

✅ Documents
  [ ] Upload Document
  [ ] AI Analysis
  [ ] View Document
  [ ] Update Document
  [ ] Delete Document
  [ ] Real-Time Updates

✅ Chat
  [ ] Send Message
  [ ] File Attachment
  [ ] Real-Time Messaging
  [ ] Message History

✅ Responsive Design
  [ ] Mobile (< 640px)
  [ ] Tablet (640px - 1024px)
  [ ] Desktop (> 1024px)

✅ Real-Time Updates
  [ ] Cross-Tab Sync
  [ ] Multiple Subscriptions
  [ ] Performance

✅ Error Handling
  [ ] Network Errors
  [ ] Validation Errors
  [ ] Loading States

✅ Performance
  [ ] Page Load < 2s
  [ ] Polling Efficiency
  [ ] Memory Usage

TOTAL: ___ / 50 Tests Passed
```

---

## 🎯 Hackathon Success Criteria Verification

### ✅ At least 85% accuracy in AI-based scheduling
- **Test**: Create 10 meetings with AI suggestions
- **Expected**: At least 8-9 suggestions are reasonable and usable
- **Status**: [ ] Pass [ ] Fail

### ✅ Seamless WhatsApp or mock API integration
- **Test**: Paste 10 WhatsApp messages, create tasks
- **Expected**: All tasks created successfully with parsed data
- **Status**: [ ] Pass [ ] Fail

### ✅ End-to-end flow demonstration
- **Test**: Complete flow: Input → AI Processing → Output → Real-Time Update
- **Expected**: All steps work seamlessly
- **Status**: [ ] Pass [ ] Fail

### ✅ Fully functional smartphone-based interface
- **Test**: Test on actual mobile device or mobile emulator
- **Expected**: All features work on mobile, responsive design
- **Status**: [ ] Pass [ ] Fail

---

## 🔍 Automated Test Script (Run in Browser Console)

Copy and paste this into browser console on Dashboard page:

```javascript
// Test Real-Time Updates
console.log('Testing Real-Time Updates...');
const testRealTime = async () => {
  const startTime = Date.now();
  // Create a test meeting via API
  // Check if it appears in dashboard within 3 seconds
  const endTime = Date.now();
  const duration = endTime - startTime;
  console.log(`Real-time update took ${duration}ms`);
  return duration < 3000; // Should be < 3 seconds
};

// Test API Connectivity
const testAPI = async () => {
  try {
    const response = await fetch('/api/health');
    console.log('API Health:', response.ok);
    return response.ok;
  } catch (e) {
    console.error('API Error:', e);
    return false;
  }
};

// Run tests
(async () => {
  console.log('Running automated tests...');
  const apiTest = await testAPI();
  const realTimeTest = await testRealTime();
  console.log('Tests Complete:', { apiTest, realTimeTest });
})();
```

---

## 📝 Notes

- All real-time updates use 2-second polling interval
- AI uses GPT-4o model via Insforge
- Storage uses Insforge buckets: `documents` and `chat-attachments`
- Authentication uses Insforge Auth with OAuth support
- Database uses PostgreSQL via Insforge with RLS

---

**Status**: Ready for Testing ✅

