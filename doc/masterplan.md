# Master Plan: Code Explainer & Visualizer

This document outlines the architecture, technology stack, directory layout, TypeScript interfaces, and implementation plan for the **Code Explainer & Visualizer** application.

---

## 1. System Architecture Overview

The application is structured as a full-stack Node.js + React application built with TypeScript. It communicates with a local **Ollama** instance to provide real-time, streaming code explanations and execution visualizations.

```mermaid
graph TD
    subgraph Client [Frontend React App]
        UI[User Interface]
        Monaco[Monaco Editor]
        Visualizer[Step-Through Visualizer]
        ExplPane[Explanation Panel]
        APIClient[API Client / EventSource]
    end

    subgraph Server [Backend Node.js Service]
        Router[Express API Router]
        ValMiddleware[Validation Middleware]
        OllamaSvc[Ollama Service]
    end

    subgraph External [AI Infrastructure]
        Ollama[Ollama Local Daemon]
    end

    UI --> Monaco
    UI --> Visualizer
    UI --> ExplPane
    UI --> APIClient
    APIClient -- HTTP POST / SSE --> Router
    Router --> ValMiddleware
    ValMiddleware --> OllamaSvc
    OllamaSvc -- Stream API --> Ollama
```

---

## 2. Directory Structure

We use a layered, feature-oriented structure to group related components, hooks, styles, and types together. This keeps the codebase maintainable and modular.

```
/client
  /public
  /src
    /assets
    /components          # Generic, reusable UI components (Button, Dropdown, Modal, Card)
    /features            # Feature-centric modules
      /code-editor
        /components      # CodeEditorContainer, EditorToolbar
        /hooks           # useMonacoDecorations
        /types           # editor.types.ts
      /explanation
        /components      # ExplanationList, ExplanationItem
        /hooks           # useExplanationStream
        /types           # explanation.types.ts
      /visualizer
        /components      # CallStackView, VariableTracker, ControlPanel
        /hooks           # useVisualizationStepper
        /types           # visualizer.types.ts
    /hooks               # Shared hooks (useTheme, useEventStream)
    /services            # API service layers
      /api.ts            # Base API service and SSE helpers
    /styles
      /index.css         # Tailwind directives and CSS variables
    /types               # App-wide global TypeScript definitions
    /utils               # Utility functions (parsers, formatters)
    /App.tsx             # Root Layout and View coordination
    /main.tsx            # App Entrypoint

/server
  /src
    /config
      /languages.ts      # Config files for language support
      /ollama.ts         # Ollama client configuration (model, base URL)
    /controllers
      /explain.controller.ts # Route handlers for code explainer & visualizer
    /middleware
      /error.middleware.ts   # Global error handling
      /rate-limit.middleware.ts # Standard rate limiter
      /validate.middleware.ts  # Input sanitization and Schema verification
    /routes
      /explain.routes.ts # API routing definition
    /services
      /ollama.service.ts # Ollama API connection, streams, and fallback handling
    /types
      /index.ts          # Shared request/response types
    /index.ts            # Server entrypoint and Express app setup
  /.env.example          # Environment variable template
  /package.json
  /tsconfig.json
```

---

## 3. Technology Stack & Design System

### Technology Stack
- **Frontend**: React (v18+), TypeScript, Vite (bundler), Tailwind CSS.
- **Code Editor**: Monaco Editor (`@monaco-editor/react`) for native syntax highlighting, line numbers, code folding, and hover interactions.
- **Backend**: Node.js, TypeScript, Express, `cors`, `helmet` (security), `zod` (validation).
- **AI Engine**: Ollama (configured locally, default model: `deepseek-coder` or `llama3`).

### Design & Aesthetics (Earthy / Natural Theme)
We avoid standard "SaaS purple/blue" in favor of an organic, premium palette featuring warm neutrals, muted greens, slate, and terracotta accents.

- **Primary Background**: Warm slate / charcoal (`#1e1e1a` to `#121210`)
- **Card / Panel Backgrounds**: Sage green tinted neutrals, soft glassmorphism borders (`rgba(143, 153, 137, 0.1)`)
- **Accents**: Muted Olive/Sage (`#8fa382`), Terracotta (`#c87d55`), Amber/Warm Yellow (`#dcb865`)
- **Typography**: `Outfit` or `Inter` from Google Fonts.
- **Interactivity**: Micro-animations on buttons, hover highlight linkages between code editor lines and explanation text.

---

## 4. Shared TypeScript Interfaces

These data structures are shared conceptually between client and server to ensure types are consistent across the network boundary.

```typescript
// Shared Types: explanation.types.ts

export type SupportedLanguage = 'javascript' | 'typescript' | 'python' | 'java' | 'cpp';

export interface CodeExplanationRequest {
  code: string;
  language: SupportedLanguage;
}

export interface CallStackFrame {
  functionName: string;
  line: number;
}

export interface VariableState {
  name: string;
  value: string;
  type: string;
}

export interface VisualizationFrame {
  step: number;
  line: number; // 1-based index
  callStack: CallStackFrame[];
  variables: VariableState[];
  description: string; // Brief description of what this step does
}

export interface ExplanationStep {
  line: number; // 1-based index mapping to the code line
  explanation: string; // The step's markdown explanation
  scope: string; // E.g., 'global', 'function calculate'
}

/**
 * The standard response event streamed from the server to the client.
 */
export interface StreamChunk {
  type: 'explanation' | 'visualization' | 'status' | 'error';
  content?: string; // Raw token string for incremental building
  data?: ExplanationStep | VisualizationFrame; // Completed structured frames/steps
  message?: string; // Status or error messages
}
```

---

## 5. Execution Visualization Strategy

We analyzed two paths for execution visualization:
1. **(a) AI-Inferred Narrative Steps**: Proposing a highly detailed prompt instructing the model to generate a sequence of structured frames containing line numbers, call stack, variables, and explanations.
2. **(b) Sandboxed Interpreter Trace**: Hooking into JS engines or remote runners (e.g., Pyodide for Python, Web Workers for JS, containers for C++).

### Selected Path: (a) AI-Inferred Narrative Steps (with JSON/Markdown Stream Parsing)
**Rationale**: Running sandboxed interpreters for 5+ languages (especially compiling C++ or running Java JVM) is extremely complex, computationally expensive, and carries heavy security/sandboxing risks on local setups. AI-inferred narrative steps scale instantly to any language via prompt configuration, fitting the "adding a language is a config change" criteria. 

To ensure reliability, the backend instructs the Ollama model to write code explanations and execution frames in a strict, structured notation. The backend parses this notation in real time and streams it as structured events to the client.

### Prompt & Formatting Specification
The prompt forces the model to structure the output using specialized tags:
```xml
[EXPLANATIONS]
LINE 1: Initialize list of numbers.
LINE 2: Check if list is empty.
[/EXPLANATIONS]

[VISUALIZATION]
STEP 1 | LINE 1 | STACK: global | VARS: numbers=[1,2,3] | DESC: Define the array.
STEP 2 | LINE 2 | STACK: global | VARS: numbers=[1,2,3] | DESC: Evaluate condition.
[/VISUALIZATION]
```
The server or frontend parses these streams line-by-line as they emerge, converting them into structured React states.

---

## 6. Ollama Service Wrapper (Server-Side)

Here is the TypeScript implementation of the backend service wrapper for Ollama. It features:
- Stream-by-stream token reading using Node fetch.
- Abort controller integration to stop LLM execution when cancelled by the user.
- Offline health check to prevent long-hanging calls if Ollama is down.

```typescript
// server/src/services/ollama.service.ts
import fetch from 'node-fetch';
import { Response } from 'express';

export interface OllamaOptions {
  model: string;
  baseUrl: string;
  temperature?: number;
}

export class OllamaService {
  private model: string;
  private baseUrl: string;
  private temperature: number;

  constructor(options: OllamaOptions) {
    this.model = options.model;
    this.baseUrl = options.baseUrl;
    this.temperature = options.temperature ?? 0.2; // Low temperature for deterministic output
  }

  /**
   * Check if the Ollama daemon is reachable and the model is loaded.
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) return false;
      const data = (await response.json()) as { models: Array<{ name: string }> };
      return data.models.some((m) => m.name.startsWith(this.model) || this.model.startsWith(m.name));
    } catch {
      return false;
    }
  }

  /**
   * Generate streaming explanations for the provided code.
   */
  async streamExplanation(
    code: string,
    language: string,
    onChunk: (text: string) => void,
    signal: AbortSignal
  ): Promise<void> {
    const prompt = this.buildPrompt(code, language);

    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        prompt: prompt,
        stream: true,
        options: {
          temperature: this.temperature,
        },
      }),
      signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama service returned error: ${response.statusText}`);
    }

    const body = response.body;
    if (!body) {
      throw new Error('Response body is null');
    }

    body.on('data', (chunk: Buffer) => {
      const lines = chunk.toString().split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line) as { response?: string; done?: boolean };
          if (parsed.response) {
            onChunk(parsed.response);
          }
        } catch (err) {
          // Gracefully ignore malformed chunks (e.g. split JSON boundaries)
        }
      }
    });

    return new Promise((resolve, reject) => {
      body.on('end', () => resolve());
      body.on('error', (err) => reject(err));
      signal.addEventListener('abort', () => {
        body.destroy();
        resolve();
      });
    });
  }

  private buildPrompt(code: string, language: string): string {
    return `You are a strict compiler tracer. Analyze the following ${language} code line-by-line.
Provide two sections in your response:

1. [EXPLANATIONS]: A line-by-line explanation mapping each line number to what it does.
2. [VISUALIZATION]: A step-by-step trace showing the line executed, call stack, variables, and description.

Format EXACTLY as:
[EXPLANATIONS]
LINE <number>: <explanation>
LINE <number>: <explanation>
[/EXPLANATIONS]

[VISUALIZATION]
STEP <number> | LINE <number> | STACK: <stack_frames_joined_by_comma> | VARS: <name>=<val> (<type>), <name>=<val> (<type>) | DESC: <description>
[/VISUALIZATION]

Code:
\`\`\`${language}
${code}
\`\`\`
`;
  }
}
```

---

## 7. Resilience & Error Handling Strategy

An "antifragile" system recovers gracefully from environmental failures. We will implement these protection layers:

1. **Service Verification**:
   - Before requesting explanation streams, the server runs `checkHealth()`.
   - If Ollama is offline or model is missing, the backend returns a clear JSON error: `OLLAMA_SERVICE_UNAVAILABLE` or `MODEL_NOT_FOUND`.
   - The frontend intercepts this error and renders a gorgeous banner with steps to troubleshoot (e.g. "Run \`ollama run deepseek-coder\` in your command line").

2. **Timeout and Cancellation**:
   - The backend limits code generation to 60 seconds.
   - The frontend implements an "Abort" button. Clicking it issues a client-side disconnection and propagates an abort signal through the backend's Fetch handler to cancel Ollama's execution instantly, freeing CPU resources.

3. **Input Sanitization**:
   - Express backend uses `zod` schema validation:
     ```typescript
     const RequestSchema = z.object({
       code: z.string().min(1).max(10000), // Protect against memory overflow
       language: z.enum(['javascript', 'typescript', 'python', 'java', 'cpp'])
     });
     ```
   - Input is checked for dangerous control structures to block prompt-injection attempts.

4. **Graceful Explanation Degradation**:
   - If the user inputs malformed code, the AI prompt is instructed to: *"If the code has syntax errors or is incomplete, explain what is present and point out the syntax issues in the explanation."*
   - Parsing middleware will fall back to using default visual traces if a step parsing fails, ensuring the application UI never throws unhandled crashes.

---

## 8. Frontend Interface Layout (Monaco & Tailwind)

The UI features a three-pane responsive layout using earthy hues, clean glassmorphism dividers, and custom typography.

```
+----------------------------------------------------------------------------------+
|  [Logo] Code Explainer & Visualizer                  Language: [ JavaScript v ]  |
+-------------------------------------------------------+--------------------------+
|  CODE INPUT (60%)                                     | EXPLANATION (40%)        |
|  +-------------------------------------------------+  | +----------------------+ |
|  | 1 | const numbers = [1, 2, 3];                  |  | | Line 1: Define list  | |
|  | 2 | let sum = 0;                                |  | |                      | |
|  | 3 | for(let num of numbers) {                   |  | | Line 2: Set sum to 0 | |
|  | 4 |   sum += num;                               |  | |                      | |
|  | 5 | }                                           |  | | Line 3-4: Loop lines | |
|  +-------------------------------------------------+  | +----------------------+ |
+-------------------------------------------------------+--------------------------+
|  VISUALIZATION STEP TRACE (Horizontal Timeline / Stepper)                        |
|  +-----------------------------------------------------------------------------+ |
|  |  [<< Prev]   Step 3 of 6: Executing line 4   [Next >>]    [Auto Play]        | |
|  |  -------------------------------------------------------------------------  | |
|  |  Call Stack: [ global ] -> [ loop ]                                         | |
|  |  Variables:  numbers: [1,2,3] (array) | sum: 1 (number) | num: 1 (number)   | |
|  |  Description: Adding current element 'num' (1) to 'sum'.                    | |
|  +-----------------------------------------------------------------------------+ |
+----------------------------------------------------------------------------------+
```

### Hover Linking Mechanics
- Hovering over an `ExplanationItem` triggers a Monaco decorator that draws a background highlight band over the corresponding line inside the Monaco editor instance.
- Clicking on a step in the visualizer timeline scrolls the Monaco editor to that line and highlights it with a debugging pointer indicator.

---

## 9. Implementation Roadmap

### Phase 1: Foundation & Backend Setup
- [ ] Initialize client (Vite + TS) and server (Express + TS).
- [ ] Establish styling directives in `client/src/styles/index.css`.
- [ ] Implement `OllamaService` with health checks and streaming connection routes.

### Phase 2: Core Vertical Slice (JavaScript focus)
- [ ] Add Monaco Editor code input component.
- [ ] Implement SSE connection streaming hook.
- [ ] Build stream parser matching tag parameters (`[EXPLANATIONS]`, `[VISUALIZATION]`).
- [ ] Wire end-to-end trace mapping for JavaScript.

### Phase 3: UI Panels & Timeline Stepper
- [ ] Create timeline controls (play, pause, next, back).
- [ ] Style variables tracker and call stack frames with earthy tones.
- [ ] Implement hover styling coordination between code lines and descriptions.

### Phase 4: Multi-Language & Resilience
- [ ] Create server language configuration maps.
- [ ] Implement timeout guards and Abort Controller pathways.
- [ ] Polish UI with error states (offline banners, invalid format warnings).
