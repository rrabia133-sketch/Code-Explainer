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
