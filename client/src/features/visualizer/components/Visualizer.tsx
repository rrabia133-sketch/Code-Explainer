import React from 'react';
import { Play, Square, ChevronLeft, ChevronRight, Layers, Database, Terminal } from 'lucide-react';
import type { VisualizationFrame } from '../../explanation/types/explanation.types';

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
    <div className="w-full glass-panel p-6 flex flex-col space-y-5 bg-gradient-to-br from-white to-[#faf9f5]/55 shadow-md">
      <div className="flex items-center justify-between border-b border-earth-border/40 pb-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-earth-sage flex items-center">
          <Terminal size={16} className="mr-1.5" />
          Execution Visualizer
        </h3>
        <div className="flex items-center space-x-3">
          <span className="px-2.5 py-1 text-[10px] font-bold bg-earth-sage/10 text-earth-sage rounded-full font-mono uppercase tracking-wider shadow-sm border border-earth-sage/10">
            Step {frames.length > 0 ? currentStep + 1 : 0} of {frames.length}
          </span>
          <div className="flex items-center space-x-1 bg-white border border-earth-border/55 p-1 rounded-full shadow-md">
            <button
              onClick={() => onStepChange(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
              className="p-1.5 rounded-full text-earth-textMuted hover:text-earth-sage hover:bg-earth-bg disabled:opacity-30 transition-all duration-150"
              title="Previous step"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={onTogglePlay}
              className={`px-5 py-2 text-[10px] font-black uppercase tracking-widest rounded-full transition-all duration-250 flex items-center space-x-1 shadow-sm hover:shadow active:scale-95 ${
                isPlaying 
                  ? 'bg-gradient-to-r from-[#8f4728] to-[#a65328] text-white animate-pulse' 
                  : 'bg-gradient-to-r from-[#485b40] to-[#526649] text-white'
              }`}
            >
              {isPlaying ? <Square size={10} fill="currentColor" /> : <Play size={10} fill="currentColor" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              onClick={() => onStepChange(Math.min(frames.length - 1, currentStep + 1))}
              disabled={currentStep === frames.length - 1 || frames.length === 0}
              className="p-1 rounded-full text-earth-textMuted hover:text-earth-sage hover:bg-earth-bg disabled:opacity-30 transition-all duration-150"
              title="Next step"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {frames.length === 0 ? (
        <div className="text-xs text-earth-textMuted text-center py-10 border border-dashed border-earth-border rounded-2xl bg-gradient-to-b from-[#faf9f5]/50 to-transparent">
          Paste some code and generate explanations to run the execution visualization.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Call Stack section */}
          <div className="bg-[#fbfbfa] rounded-2xl p-5 border border-earth-border/50 shadow-sm flex flex-col">
            <h4 className="text-[10px] font-black text-earth-textMuted uppercase mb-4 tracking-widest font-mono flex items-center border-b border-earth-border/20 pb-2">
              <Layers size={13} className="text-earth-sage mr-1.5" />
              Call Stack
            </h4>
            <div className="flex flex-col-reverse space-y-2.5 space-y-reverse overflow-y-auto max-h-52 pr-1 custom-scrollbar">
              {currentFrame?.callStack.map((stack, idx) => (
                <div
                  key={idx}
                  className="px-3.5 py-2.5 rounded-xl border border-earth-sage/15 border-l-4 border-l-earth-sage/65 bg-[#ffffff] hover:border-earth-sage/40 hover:bg-[#fafaf8] transform hover:-translate-y-0.5 transition-all duration-200 text-earth-textMain text-xs font-mono flex justify-between items-center shadow-[0_2px_8px_rgba(82,102,73,0.04)]"
                >
                  <span className="font-bold text-earth-textMain">{stack.functionName}</span>
                  <span className="text-[9px] px-2 py-0.5 rounded-md bg-earth-sage/10 text-earth-sage border border-earth-sage/20 uppercase tracking-wider font-bold">Line {stack.line}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Variable State section */}
          <div className="bg-[#fbfbfa] rounded-2xl p-5 border border-earth-border/50 shadow-sm col-span-2 flex flex-col min-h-[220px]">
            <h4 className="text-[10px] font-black text-earth-textMuted uppercase mb-4 tracking-widest font-mono flex items-center border-b border-earth-border/20 pb-2">
              <Database size={13} className="text-earth-terracotta mr-1.5" />
              Variable State
            </h4>
            <div className="flex-1 overflow-y-auto max-h-40 custom-scrollbar pr-1">
              {currentFrame?.variables.length === 0 ? (
                <span className="text-xs text-earth-textMuted italic pl-1 block py-3">No active variables in scope</span>
              ) : (
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="text-earth-textMuted border-b border-earth-border/40 bg-earth-sage/5">
                      <th className="pb-2 pt-1.5 pl-3 font-bold uppercase tracking-wider text-[9px] rounded-l-lg">Name</th>
                      <th className="pb-2 pt-1.5 font-bold uppercase tracking-wider text-[9px]">Value</th>
                      <th className="pb-2 pt-1.5 pr-3 font-bold uppercase tracking-wider text-[9px] rounded-r-lg">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentFrame?.variables.map((v, i) => (
                      <tr key={i} className="border-b border-earth-border/20 hover:bg-[#fafaf8] transition-colors duration-150">
                        <td className="py-2.5 pl-3 text-earth-terracotta font-extrabold">{v.name}</td>
                        <td className="py-2.5 text-earth-textMain font-semibold">{v.value}</td>
                        <td className="py-2.5 pr-3">
                          <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-earth-amber/10 text-earth-amber uppercase tracking-wider border border-earth-amber/20">{v.type}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            
            {/* Event Description bar */}
            <div className="mt-5 pt-4 border-t border-earth-border/40 flex items-start">
              <div className="flex-1 px-4 py-3 rounded-xl border border-earth-amber/25 bg-earth-amber/5 text-xs text-earth-textMain leading-relaxed font-mono flex items-start shadow-sm">
                <Terminal size={14} className="text-earth-amber mt-0.5 mr-2.5 flex-shrink-0" />
                <div>
                  <span className="font-black text-earth-amber uppercase tracking-wider mr-1.5">Event:</span>
                  {currentFrame?.description}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
