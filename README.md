# 🧠 Edcognito — Collaborative Study Companion

<div align="center">



**Real-time collaborative study rooms with encrypted chat, video conferencing, focus tracking & Pomodoro timer.**


🔗 **Live Demo:** [https://ed-cognito.vercel.app](https://ed-cognito.vercel.app)

</div>

---

## 🎯 Problem Statement

### Who is the user?
Students, self-learners, and small study groups who struggle to stay focused and accountable while studying alone or remotely.

### What problem are we solving?
Traditional video call apps like Zoom or Google Meet are built for meetings — not studying. They lack:

- Focus analytics to detect when you've gone inactive
- Pomodoro timers synced across multiple participants
- End-to-end encrypted spaces for private study groups
- A room system designed specifically around study sessions

### Why does this matter?
Studies show that accountability partners increase study consistency by over 60%. Edcognito brings that accountability online — combining real-time presence, focus scoring, encrypted chat, and collaborative tools all in one purpose-built app.

---

## ✨ Features

### 🔐 Authentication
- Email and password sign-up / login via Firebase Auth
- Protected routes — unauthenticated users are always redirected to login
- Persistent sessions across browser refreshes
- Editable user profile with display name and avatar upload

### 🏠 Study Room Management
- Create named study rooms with optional password protection
- Enable end-to-end AES-256 encryption with a custom key (PBKDF2 derived)
- Browse all available rooms in real time via Firestore
- Join protected rooms with password and encryption key verification
- Shareable invite links auto-copied to clipboard on room creation

### 💬 Real-time Encrypted Chat
- Live messages synced via Firestore onSnapshot listener
- Direct messages (DM) between individual participants
- Full message encryption — ciphertext stored in Firestore, plaintext never leaves the browser
- Visual locked indicator when a message cannot be decrypted with the current key

### 📹 Video and Audio — WebRTC
- Peer-to-peer webcam, microphone, and screen sharing
- STUN and TURN server configuration for NAT traversal
- Perfect-negotiation pattern to gracefully resolve offer collisions
- Live presence panel showing who has camera, mic, or screen sharing active

### 🍅 Pomodoro Timer
- Shared room-synced focus timer visible to all participants
- Real-time progress ring with clock-drift correction using server timestamps

### 📊 Focus Intelligence
- Passive activity detection via mouse, keyboard, touch, and scroll events
- Focus Score (0–100) that drains during inactivity and recovers on return
- Streak tracker counting uninterrupted active minutes
- Tab-visibility detection using the Page Visibility API
- Streak break counter for self-awareness and accountability

### 🔗 Invite and Sharing
- One-click invite link generation with token-based validation
- Invite links persist across sessions using localStorage

---

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| Frontend Framework | React 19 with Functional Components and Hooks |
| Build Tool | Vite 8 |
| Routing | React Router DOM v7 |
| Styling | Tailwind CSS v4 |
| Backend / BaaS | Firebase — Authentication, Firestore, Storage |
| Real-time Communication | WebRTC peer-to-peer via Firestore signaling |
| Encryption | CryptoJS — AES-256-CBC with PBKDF2 key derivation |
| Deployment | Vercel |

---

## ⚛️ React Concepts Demonstrated

### Core Concepts

| Concept | Where Used |
|---|---|
| useState | Room form state, auth state, chat messages, presence, media streams |
| useEffect | Firestore subscriptions, WebRTC signals, heartbeat timer, page events |
| useRef | Media stream refs, peer connection map, avatar file input |
| Conditional Rendering | Protected routes, loading states, modal dialogs, locked messages |
| Lists and Keys | Rooms list, messages list, presence panel, nav items |
| Functional Components | Every single component in the project |
| Props and Composition | RoomProvider, ProtectedRoute, AppShell, BentoCard, StatPill |

### Intermediate Concepts

| Concept | Where Used |
|---|---|
| Lifting State Up | Room and auth state lifted into Context providers, passed down to all children |
| Controlled Components | All form inputs — room name, password, encryption key, chat |
| React Router | Routes: /, /auth, /home, /home/:roomId, * (404) |
| Context API | AuthContext for global auth, RoomContext for per-room state |

### Advanced Concepts

| Concept | Where Used |
|---|---|
| useMemo | Presence filtering, message decryption, visibleRooms mapping, focus score |
| useCallback | All WebRTC callbacks, sendMessage, generateInviteLink, media controls |
| useRef | Peer connection map, ICE candidate buffer, stream refs, negotiation state |
| React.lazy + Suspense | All 4 pages are lazy-loaded with a full-screen spinner fallback |
| startTransition | Defers non-urgent state resets on room navigation |
| Custom Hooks | useFocusMetrics, useCrypto, usePomodoroSync, usePageVisibility |
| Error Boundary | GlobalErrorBoundary wraps the entire application |
| Performance | Memoized context value, stable callback refs, deferred transitions |

---

## 🗂️ Project Structure

```
src/
├── components/
│   ├── dashboard/
│   │   ├── ChatPanel.jsx
│   │   ├── CollaborationDeck.jsx
│   │   ├── FocusIntelligencePanel.jsx
│   │   ├── FocusPanel.jsx
│   │   ├── HeaderBar.jsx
│   │   ├── PomodoroEngine.jsx
│   │   ├── RoomManagementPanel.jsx
│   │   ├── SharePanel.jsx
│   │   └── TimerPanel.jsx
│   ├── forms/
│   │   └── AuthForm.jsx
│   ├── layout/
│   │   └── AppShell.jsx
│   ├── ui/
│   │   ├── BentoCard.jsx
│   │   └── StatPill.jsx
│   ├── MeetControlPanel.jsx
│   └── ProtectedRoute.jsx
│
├── context/
│   ├── AuthContext.jsx
│   ├── RoomContext.jsx
│   ├── useAuth.js
│   └── useRoom.js
│
├── hooks/
│   ├── useCrypto.js
│   ├── useFocusMetrics.js
│   ├── usePageVisibility.js
│   └── usePomodoroSync.js
│
├── pages/
│   ├── AuthPage.jsx
│   ├── RoomPage.jsx
│   ├── RoomDetailPage.jsx
│   └── NotFoundPage.jsx
│
├── services/
│   ├── firebase.js
│   ├── roomService.js
│   └── authErrors.js
│
├── App.jsx
├── GlobalErrorBoundary.jsx
├── main.jsx
└── index.css
```


## 🌐 Live Deployment

Deployed on **Vercel** with automatic CI/CD from the main branch.

🔗 **Live URL:** [https://ed-cognito.vercel.app](https://ed-cognito.vercel.app)

---



