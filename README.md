# LearnBridge

An inclusive, prerequisite-aware AI learning companion built around a continuous **Diagnose → Bridge → Reassess** learning cycle for DC Circuits (30 concepts, 56 prerequisite edges, 90 diagnostic items, 60 reassessment items, bilingual English & Tamil content, and misconceptions).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and optionally configure `GEMINI_API_KEY` and `GEMINI_MODEL` (defaults to `gemini-helium`). The core DC Circuits workflow works offline without an AI key.
3. Run unit tests:
   ```bash
   npm test
   ```
4. Start development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   ```

## Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Framer Motion, React Flow (`@xyflow/react`), Recharts, Lucide Icons, `pdfjs-dist`, Web Speech API.
- **Backend**: Express (`server.ts`) with replaceable server-side AI provider interface (`server/aiService.ts`) powered by `@google/genai` Interactions API + Zod schema validation.
- **Persistence**: Local-first (`localStorage`) offline fallback synced with Firebase Auth & Cloud Firestore (`firebase-applet-config.json`, `firestore.rules`, `storage.rules`) when signed in.

## Notes

- `DC_Circuits.pdf` was not included in the uploaded workspace attachments, so a curated 4-page DC Circuits reference guide is pre-loaded in Document Intelligence alongside full local PDF/TXT/image upload support.
