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
  const [isPlaying, setIsPlaying] = useState(false);

  // Sync editor highlights with hovered line or visual trace step line
  const activeHighlightLine = hoveredLine !== undefined
    ? hoveredLine
    : (data.visualizationFrames.length > 0
        ? data.visualizationFrames[currentStep]?.line
        : undefined);

  // Handle Autoplay behavior
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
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
