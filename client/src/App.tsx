import React, { useState, useEffect } from 'react';
import { Sparkles, XCircle, BookOpen, HelpCircle } from 'lucide-react';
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
      <header className="px-8 py-4 border-b border-earth-border/40 backdrop-blur-md bg-white/70 sticky top-0 z-50 grid grid-cols-1 md:grid-cols-3 items-center gap-4 shadow-sm">
        {/* Left section: Visual accent/badge */}
        <div className="hidden md:flex items-center space-x-2">
          <div className="h-2 w-2 rounded-full bg-earth-sage shadow-[0_0_8px_rgba(82,102,73,0.6)] animate-pulse"></div>
          <span className="text-[10px] font-bold text-earth-textMuted uppercase tracking-wider">Engine: Llama 3.2</span>
        </div>

        {/* Center section: Centered Heading */}
        <div className="flex flex-col items-center justify-center text-center">
          <h1 className="bg-gradient-to-r from-[#a65328] via-[#9e7b1b] to-[#526649] bg-clip-text text-transparent text-xl md:text-2xl font-black tracking-widest uppercase mb-1">
            Code Explainer & Visualizer
          </h1>
          <p className="text-[10px] text-earth-textMuted font-bold uppercase tracking-wider">
            Trace execution flow and variable states dynamically
          </p>
        </div>

        {/* Right section: Controls (Dropdown and Explainer button) */}
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-3.5">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-bold text-earth-textMuted uppercase tracking-wider">Lang:</span>
            <select
              value={selectedLang.id}
              onChange={handleLanguageChange}
              className="bg-white border-2 border-earth-sage/30 hover:border-earth-sage px-5 py-2.5 rounded-full text-xs font-bold text-earth-sage focus:outline-none focus:ring-4 focus:ring-earth-sage/10 transition-all duration-300 cursor-pointer shadow-md"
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
            className={`px-8 py-2.5 text-xs font-extrabold uppercase tracking-wider rounded-full shadow-md transform hover:-translate-y-0.5 active:scale-95 transition-all duration-300 flex space-x-2 text-[#faf9f5] ${loading
              ? 'bg-gradient-to-r from-[#8f4728] to-[#a65328] hover:shadow-lg hover:shadow-earth-terracotta/30'
              : 'bg-gradient-to-r from-[#485b40] to-[#526649] hover:shadow-lg hover:shadow-earth-sage/30'
              }`}
          >
            {loading ? (
              <>
                <XCircle size={18} />
                <span>Cancel</span>
              </>
            ) : (
              <>
                <Sparkles size={18} />
                <span>Explain Code</span>
              </>
            )}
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
          <div className="flex items-center space-x-2 border-b border-earth-border pb-3 mb-4">
            <BookOpen size={18} className="text-earth-sage" />
            <span className="text-sm font-semibold tracking-wide text-earth-sage uppercase">
              Explanation Panel
            </span>
          </div>
          {error && (
            <div className="p-4 mb-4 rounded bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}
          {data.explanations.length === 0 && !loading && !error ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border border-dashed border-earth-border rounded-xl bg-gradient-to-b from-[#faf9f5]/50 to-transparent">
              <HelpCircle size={32} className="text-earth-textMuted/40 mb-3" />
              <h4 className="text-sm font-bold text-earth-textMain mb-1">No Explanations Yet</h4>
              <p className="text-xs text-earth-textMuted max-w-[240px] leading-relaxed">
                Click the <strong>Explain Code</strong> button in the toolbar to stream a step-by-step trace analysis of your snippet.
              </p>
            </div>
          ) : (
            <ExplanationList
              steps={data.explanations}
              onHoverLine={setHoveredLine}
            />
          )}
          {loading && (
            <div className="flex items-center space-x-2 text-earth-sage mt-4 text-xs font-mono">
              <span className="h-2 w-2 rounded-full bg-earth-sage pulse-glow-dot"></span>
              <span>Streaming response...</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
