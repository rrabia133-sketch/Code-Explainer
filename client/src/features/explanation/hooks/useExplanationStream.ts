import { useState, useRef } from 'react';
import { parseExplanationStream } from '../../../utils/streamParser';
import type { ParsedStreamResult } from '../../../utils/streamParser';

export const useExplanationStream = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ParsedStreamResult>({ explanations: [], visualizationFrames: [] });
  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = async (code: string, language: string) => {
    setLoading(true);
    setError(null);
    setData({ explanations: [], visualizationFrames: [] });

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('http://localhost:5000/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.message || 'Failed to connect to explanation engine.');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('No readable stream body from API response');

      let bufferText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            try {
              const parsed = JSON.parse(jsonStr);
              if (parsed.type === 'chunk' && parsed.content) {
                bufferText += parsed.content;
                const result = parseExplanationStream(bufferText);
                setData(result);
              }
              if (parsed.type === 'done') break;
            } catch {
              // Ignore partial JSON boundaries
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      const errorMsg = err instanceof Error ? err.message : 'An unexpected streaming error occurred.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const cancelStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
    }
  };

  return { loading, error, data, startStream, cancelStream };
};
