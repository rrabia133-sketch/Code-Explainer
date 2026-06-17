# Phase 2: Backend Core & Ollama Integration

This document guides you through setting up the server entry point, validation middleware, routing structures, and the streaming connection to your local Ollama daemon.

---

## 1. Application Entry Point

Create `/server/src/index.ts` to spin up Express, configure security headers via Helmet, handle Cross-Origin Resource Sharing (CORS), and mount our explanation routes.

```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import explainRoutes from './routes/explain.routes';
import { errorHandler } from './middleware/error.middleware';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json());

// Main API Router mount
app.use('/api', explainRoutes);

// Global Exception boundary handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

---

## 2. Middleware Implementation

### 2.1 Input Validation Schema (`/server/src/middleware/validate.middleware.ts`)
We use Zod to assert request body contents, protecting the server against empty codes, dangerous buffer overflow inputs, and invalid languages.

```typescript
import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';

export const validate = (schema: AnyZodObject) => 
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
        return;
      }
      next(error);
    }
  };
```

### 2.2 Global Error Handler (`/server/src/middleware/error.middleware.ts`)
Ensures unhandled exceptions yield structured JSON messages rather than leaking internal traces.

```typescript
import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('[Unhandled Error]:', err);
  
  const statusCode = err.status || 500;
  const message = err.message || 'An unexpected server error occurred.';

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    message,
  });
};
```

---

## 3. Ollama Service Class

Create `/server/src/services/ollama.service.ts` to manage fetching, checking node health, and streaming responses back.

```typescript
import fetch from 'node-fetch';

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
    this.temperature = options.temperature ?? 0.2;
  }

  /**
   * Health Check: Verifies Ollama is running and has the model loaded.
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
   * Stream Generation: Streams tokens from Ollama to callback function.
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
        options: { temperature: this.temperature },
      }),
      signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama service returned error: ${response.statusText}`);
    }

    const body = response.body;
    if (!body) throw new Error('Response body is null');

    body.on('data', (chunk: Buffer) => {
      const lines = chunk.toString().split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line) as { response?: string; done?: boolean };
          if (parsed.response) {
            onChunk(parsed.response);
          }
        } catch {
          // Ignore partial boundaries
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
    return `You are an expert compiler trace tool. Analyze the following ${language} code.
Provide two structured sections:

1. [EXPLANATIONS]
List explanations for lines in format:
LINE <line_number>: <explanation>
...
[/EXPLANATIONS]

2. [VISUALIZATION]
List trace execution frames (minimum 3 steps or up to execution end) in format:
STEP <step_number> | LINE <line_number> | STACK: <fns_joined_by_comma> | VARS: <name>=<val> (<type>), ... | DESC: <step_description>
...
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

## 4. API Endpoints & Routing

### 4.1 Routing Definition (`/server/src/routes/explain.routes.ts`)
```typescript
import { Router } from 'express';
import { explainCode } from '../controllers/explain.controller';
import { validate } from '../middleware/validate.middleware';
import { z } from 'zod';

const router = Router();

const ExplainRequestSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Code snippet cannot be empty').max(10000, 'Code too long'),
    language: z.enum(['javascript', 'typescript', 'python', 'java', 'cpp'], {
      errorMap: () => ({ message: 'Unsupported programming language' })
    })
  })
});

router.post('/explain', validate(ExplainRequestSchema), explainCode);

export default router;
```

### 4.2 Endpoint Stream Controller (`/server/src/controllers/explain.controller.ts`)
Processes requests, coordinates Ollama health checks, sets Server-Sent Events (SSE) headers, and pipes the output stream directly to the client.

```typescript
import { Request, Response, NextFunction } from 'express';
import { OllamaService } from '../services/ollama.service';

const ollamaService = new OllamaService({
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  model: process.env.OLLAMA_MODEL || 'deepseek-coder'
});

export const explainCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { code, language } = req.body;

  // 1. Health pre-check
  const isHealthy = await ollamaService.checkHealth();
  if (!isHealthy) {
    res.status(503).json({
      error: 'OLLAMA_SERVICE_UNAVAILABLE',
      message: `Ollama is offline or model (${process.env.OLLAMA_MODEL}) is not loaded. Please start Ollama.`
    });
    return;
  }

  // 2. Client connection setup for SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const controller = new AbortController();
  req.on('close', () => {
    controller.abort(); // Cancel Ollama operation if user disconnects
  });

  try {
    await ollamaService.streamExplanation(
      code,
      language,
      (textChunk) => {
        res.write(`data: ${JSON.stringify({ type: 'chunk', content: textChunk })}\n\n`);
      },
      controller.signal
    );
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
  } catch (error: any) {
    if (error.name === 'AbortError') {
      res.end();
      return;
    }
    next(error);
  }
};
```
