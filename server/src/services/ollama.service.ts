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
        (body as any).destroy?.();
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
