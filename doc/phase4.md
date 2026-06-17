# Phase 4: Streaming, Parsing & Visualizer UI

This document outlines setting up the type declarations, the Event Stream hook, stream parser utility, and visual components to build the execution tracing UI.

---

## 1. Type Declarations

Create `/client/src/features/explanation/types/explanation.types.ts` containing common interfaces:

```typescript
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
  line: number;
  callStack: CallStackFrame[];
  variables: VariableState[];
  description: string;
}

export interface ExplanationStep {
  line: number;
  explanation: string;
  scope: string;
}
```

---

## 2. Stream Parser Utility

Create `/client/src/utils/streamParser.ts` to convert the string buffers streamed from Ollama into react state frames.

```typescript
import { ExplanationStep, VisualizationFrame } from '../features/explanation/types/explanation.types';

export interface ParsedStreamResult {
  explanations: ExplanationStep[];
  visualizationFrames: VisualizationFrame[];
}

export function parseExplanationStream(rawText: string): ParsedStreamResult {
  const explanations: ExplanationStep[] = [];
  const visualizationFrames: VisualizationFrame[] = [];

  // Extract Explanations block
  const expMatch = rawText.match(/\[EXPLANATIONS\]([\s\S]*?)(?:\[\/EXPLANATIONS\]|$)/);
  if (expMatch && expMatch[1]) {
    const lines = expMatch[1].split('\n');
    for (const line of lines) {
      const match = line.match(/^LINE\s+(\d+)\s*:\s*(.+)$/i);
      if (match) {
        explanations.push({
          line: parseInt(match[1], 10),
          explanation: match[2].trim(),
          scope: 'global',
        });
      }
    }
  }

  // Extract Visualization block
  const visMatch = rawText.match(/\[VISUALIZATION\]([\s\S]*?)(?:\[\/VISUALIZATION\]|$)/);
  if (visMatch && visMatch[1]) {
    const lines = visMatch[1].split('\n');
    for (const line of lines) {
      const parts = line.split('|').map((p) => p.trim());
      if (parts.length >= 5) {
        const stepNum = parseInt(parts[0].replace(/STEP/i, '').trim(), 10);
        const lineNum = parseInt(parts[1].replace(/LINE/i, '').trim(), 10);
        
        const stackStr = parts[2].replace(/STACK:/i, '').trim();
        const callStack = stackStr ? stackStr.split(',').map((f) => ({
          functionName: f.trim(),
          line: lineNum
        })) : [];

        const varsStr = parts[3].replace(/VARS:/i, '').trim();
        const variables = varsStr ? varsStr.split(',').map((v) => {
          const [eqPart, typePart] = v.split('(');
          const [name, val] = eqPart.split('=');
          return {
            name: name?.trim() || '',
            value: val?.trim() || 'undefined',
            type: typePart ? typePart.replace(')', '').trim() : 'any'
          };
        }).filter((v) => v.name !== '') : [];

        const description = parts[4].replace(/DESC:/i, '').trim();

        if (!isNaN(stepNum) && !isNaN(lineNum)) {
          visualizationFrames.push({
            step: stepNum,
            line: lineNum,
            callStack,
            variables,
            description,
          });
        }
      }
    }
  }

  return { explanations, visualizationFrames };
}
```

---

## 3. Streaming EventSource Hook

Create `/client/src/features/explanation/hooks/useExplanationStream.ts` to handle streaming and cancellations.

```typescript
import { useState, useRef } from 'react';
import { parseExplanationStream, ParsedStreamResult } from '../../../utils/streamParser';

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
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'An unexpected streaming error occurred.');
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
```

---

## 4. Visual Components

### 4.1 Explanation List Component (`/client/src/features/explanation/components/ExplanationList.tsx`)
Displays line explanations and communicates hovered lines back to highlight lines inside Monaco.

```tsx
import React from 'react';
import { ExplanationStep } from '../types/explanation.types';

interface ExplanationListProps {
  steps: ExplanationStep[];
  onHoverLine: (line: number | undefined) => void;
}

export const ExplanationList: React.FC<ExplanationListProps> = ({ steps, onHoverLine }) => {
  return (
    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
      {steps.map((step, idx) => (
        <div
          key={idx}
          onMouseEnter={() => onHoverLine(step.line)}
          onMouseLeave={() => onHoverLine(undefined)}
          className="p-3 rounded-lg border border-earth-border bg-[rgba(30,30,26,0.3)] hover:bg-[rgba(143,153,137,0.08)] transition-all cursor-pointer flex flex-col space-y-1"
        >
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-earth-sage uppercase">
              Line {step.line}
            </span>
            <span className="text-[10px] text-earth-textMuted uppercase tracking-wider font-mono">
              Scope: {step.scope}
            </span>
          </div>
          <p className="text-sm text-earth-textMain leading-relaxed">
            {step.explanation}
          </p>
        </div>
      ))}
    </div>
  );
};
```

### 4.2 Stepper trace Tracker Component (`/client/src/features/visualizer/components/Visualizer.tsx`)
Provides buttons to step backward or forward through running states.

```tsx
import React from 'react';
import { Play, Square, ChevronLeft, ChevronRight } from 'lucide-react';
import { VisualizationFrame } from '../../explanation/types/explanation.types';

interface VisualizerProps {
  frames: VisualizationFrame[];
  currentStep: number;
  onStepChange: (step: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export const Visualizer: React.FC<VisualizerProps> = ({
  frames,
  currentStep,
  onStepChange,
  isPlaying,
  onTogglePlay,
}) => {
  const currentFrame = frames[currentStep];

  return (
    <div className="w-full glass-panel p-6 flex flex-col space-y-4">
      <div className="flex items-center justify-between border-b border-earth-border pb-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-earth-sage">
          Execution Visualizer
        </h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onStepChange(Math.max(0, currentStep - 1))}
            disabled={currentStep === 0}
            className="p-1 rounded bg-earth-panel hover:bg-earth-border disabled:opacity-50"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={onTogglePlay}
            className="px-3 py-1 text-xs font-semibold uppercase rounded bg-earth-sage text-earth-bg hover:opacity-90 flex items-center space-x-1"
          >
            {isPlaying ? <Square size={12} /> : <Play size={12} />}
            <span>{isPlaying ? 'Pause' : 'Auto Play'}</span>
          </button>
          <button
            onClick={() => onStepChange(Math.min(frames.length - 1, currentStep + 1))}
            disabled={currentStep === frames.length - 1 || frames.length === 0}
            className="p-1 rounded bg-earth-panel hover:bg-earth-border disabled:opacity-50"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {frames.length === 0 ? (
        <div className="text-sm text-earth-textMuted text-center py-6">
          Paste some code and generate explanations to run the execution visualization.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-earth-panel rounded-lg p-4 border border-earth-border">
            <h4 className="text-xs font-bold text-earth-textMuted uppercase mb-3">Call Stack</h4>
            <div className="flex flex-col-reverse space-y-2 space-y-reverse">
              {currentFrame?.callStack.map((stack, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 rounded bg-opacity-20 border border-earth-sage bg-earth-sage text-earth-sage text-xs font-mono flex justify-between"
                >
                  <span>{stack.functionName}</span>
                  <span className="opacity-70">Line {stack.line}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-earth-panel rounded-lg p-4 border border-earth-border col-span-2 flex flex-col">
            <h4 className="text-xs font-bold text-earth-textMuted uppercase mb-3">Variable State</h4>
            <div className="flex-1 overflow-y-auto max-h-40 custom-scrollbar space-y-2">
              {currentFrame?.variables.length === 0 ? (
                <span className="text-xs text-earth-textMuted italic">No active variables</span>
              ) : (
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="text-earth-textMuted border-b border-earth-border">
                      <th className="pb-1">Name</th>
                      <th className="pb-1">Value</th>
                      <th className="pb-1">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentFrame?.variables.map((v, i) => (
                      <tr key={i} className="border-b border-earth-border border-opacity-50">
                        <td className="py-2 text-earth-terracotta font-semibold">{v.name}</td>
                        <td className="py-2 text-earth-textMain">{v.value}</td>
                        <td className="py-2 text-earth-amber italic">{v.type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-earth-border text-xs text-earth-textMuted font-mono">
              <strong className="text-earth-sage">Event: </strong>
              {currentFrame?.description}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

---

## 5. Wiring Everything Together

Update `/client/src/App.tsx` to handle visual changes:

```tsx
import React, { useState, useEffect } from 'react';
import { CodeEditor } from './features/code-editor/components/CodeEditor';
import { ExplanationList } from './features/explanation/components/ExplanationList';
import { Visualizer } from './features/visualizer/components/Visualizer';
import { useExplanationStream } from './features/explanation/hooks/useExplanationStream';
import { SUPPORTED_LANGUAGES } from './features/code-editor/config/languages';

export default function App() {
  const [selectedLang, setSelectedLang] = useState(SUPPORTED_LANGUAGES[0]);
  const [code, setCode] = useState(selectedLang.defaultSnippet);
  
  const { loading, error, data, startStream, cancelStream } = useExplanationStream();
  const [currentStep, setCurrentStep] = useState(0);
  const [hoveredLine, setHoveredLine] = useState<number | undefined>(undefined);
  const [activeHighlightLine, setActiveHighlightLine] = useState<number | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);

  // Sync editor highlights with hovered line or visual trace step line
  useEffect(() => {
    if (hoveredLine !== undefined) {
      setActiveHighlightLine(hoveredLine);
    } else if (data.visualizationFrames.length > 0) {
      setActiveHighlightLine(data.visualizationFrames[currentStep]?.line);
    } else {
      setActiveHighlightLine(undefined);
    }
  }, [hoveredLine, currentStep, data.visualizationFrames]);

  // Handle Autoplay behavior
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && data.visualizationFrames.length > 0) {
      interval = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev >= data.visualizationFrames.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1800);
    }
    return () => clearInterval(interval);
  }, [isPlaying, data.visualizationFrames]);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const found = SUPPORTED_LANGUAGES.find(l => l.id === e.target.value);
    if (found) {
      setSelectedLang(found);
      setCode(found.defaultSnippet);
      setCurrentStep(0);
      setIsPlaying(false);
    }
  };

  const handleGenerate = () => {
    setIsPlaying(false);
    setCurrentStep(0);
    startStream(code, selectedLang.id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-earth-bg text-earth-textMain">
      <header className="px-8 py-4 border-b border-earth-border flex items-center justify-between bg-earth-panel">
        <h1 className="text-xl font-bold tracking-tight text-earth-sage">
          Code Explainer & Visualizer
        </h1>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <select
              value={selectedLang.id}
              onChange={handleLanguageChange}
              className="bg-earth-bg border border-earth-border px-3 py-1.5 rounded-md text-sm text-earth-textMain focus:outline-none focus:border-earth-sage"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={loading ? cancelStream : handleGenerate}
            className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
              loading 
                ? 'bg-earth-terracotta text-earth-textMain hover:opacity-90' 
                : 'bg-earth-sage text-earth-bg hover:opacity-90'
            }`}
          >
            {loading ? 'Cancel' : 'Explain Code'}
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-5 gap-6 overflow-hidden">
        <div className="lg:col-span-3 h-[500px] lg:h-full flex flex-col space-y-6">
          <div className="flex-1 min-h-[300px]">
            <CodeEditor
              code={code}
              onChange={setCode}
              language={selectedLang.monacoId}
              activeLine={activeHighlightLine}
            />
          </div>
          <Visualizer
            frames={data.visualizationFrames}
            currentStep={currentStep}
            onStepChange={setCurrentStep}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying(!isPlaying)}
          />
        </div>

        <div className="lg:col-span-2 flex flex-col h-[500px] lg:h-full glass-panel p-6 overflow-hidden">
          <span className="text-sm font-semibold tracking-wide text-earth-sage uppercase mb-4">
            Explanation Panel
          </span>
          {error && (
            <div className="p-4 mb-4 rounded bg-red-900 bg-opacity-30 border border-red-800 text-xs text-red-300">
              {error}
            </div>
          )}
          {data.explanations.length === 0 && !loading && !error ? (
            <div className="text-earth-textMuted italic text-sm">
              Press "Explain Code" to start generating step tracing.
            </div>
          ) : (
            <ExplanationList
              steps={data.explanations}
              onHoverLine={setHoveredLine}
            />
          )}
          {loading && (
            <div className="flex items-center space-x-2 text-earth-sage mt-4 text-xs font-mono">
              <span className="animate-pulse">●</span> Streaming response...
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
```
