# AGENT.md - Project Context & Directives

## 1. Project Mission
Build a "Full-Stack Agentic AI Interview & Upskilling Platform."
The platform has three core pillars:
1.  **Candidate Interface:** An Agentic AI-driven web IDE that conducts DSA interviews via voice (STT/TTS) and tracks user behavior (anti-cheat).
2.  **HR Portal:** A filtering dashboard where recruiters view candidates based on "Coding Patterns" and "AI Scores" rather than just pass/fail.
3.  **LMS/Upskilling:** A module that generates roadmaps and serves video content to make candidates job-ready.

## 2. Technology Stack (Strict)
* **Frontend:** React.js (Vite), Tailwind CSS, Monaco Editor (for the IDE).
* **Backend:** Node.js, Express.js, Socket.io (for real-time AI audio streaming).
* **Database:** PostgreSQL with Prisma ORM.
* **AI & ML (Google Cloud Vertex AI):**
    * *Brain:* Gemini 2.5 Flash (for logic/conversation).
    * *Voice:* Vertex AI Chirp 3 (Text-to-Speech).
    * *Ears:* Vertex AI Transcriber (Speech-to-Text).
* **Authentication:** Custom JWT Auth. 
    * Strategies: Email/Password (SMTP OTP verification), Google OAuth, GitHub OAuth.
    * *Note:* Do not use Auth0 or Firebase Auth. Build custom middleware.

## 3. Core Architecture Rules
* **Anti-Cheat Implementation:** The frontend must track `blur`, `focus`, `paste` events, and keystroke intervals. These are sent via telemetry to the backend to calculate a "Suspicion Score."
* **Agent Loop:** * User Audio -> Backend (Stream) -> Vertex STT -> Text.
    * Text + Code Context -> Gemini 2.5 Flash -> Response Text.
    * Response Text -> Vertex Chirp 3 -> Audio Buffer -> Frontend (Play).
* **Data Models:** * `User` (Candidates/HR), `Assessment` (Questions), `Submission` (Code + Metrics), `Roadmap` (LMS).

## 4. Coding Standards
* Use Functional Components and Hooks for React.
* Use `async/await` for all backend operations.
* All environment variables (GCP credentials, DB URL) must be loaded via `dotenv`.
* Error handling: Wrap all async routes in `try/catch` and pass errors to a global error handler middleware.

---

## 5. Phase-by-Phase Implementation Plan

### Phase 1: Foundation (Backend & Auth)
* Initialize Node/Express project structure.
* Setup Prisma with PostgreSQL.
* Implement `User` model.
* Build Auth Controller: Register (with SMTP OTP), Login, Google/GitHub strategies.
* Protect routes with JWT Middleware.

### Phase 2: The Assessment Engine (Frontend & IDE)
* Setup React with Vite + Tailwind.
* Implement `Monaco Editor` component.
* Implement "Behavior Tracker" (Anti-Cheat):
    * Track tab switches (blur).
    * Track copy-paste events.
    * Track keystroke timestamps.
* Create API to save `Submission` data with these metrics.

### Phase 3: Agentic AI Core (Vertex AI)
* Setup GCP Vertex AI Node.js SDK.
* Create the "Interviewer Class" in backend:
    * Method `transcribeAudioStream()`
    * Method `generateResponse(code, conversationHistory)` using Gemini 2.5 Flash.
    * Method `synthesizeSpeech(text)` using Chirp 3.
* Connect Frontend Audio (MediaRecorder) to Backend via Socket.io.

### Phase 4: HR Dashboard
* Fetch and display candidate list filtered by `suspicionScore` and `aiScore`.
* Visual replay of code evolution (optional).

### Phase 5: LMS & Roadmap
* Generate Roadmaps using Gemini based on interview performance.
* Fetch YouTube links via API based on roadmap topics.