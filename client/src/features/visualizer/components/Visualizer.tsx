import React from 'react';
import { Play, Square, ChevronLeft, ChevronRight } from 'lucide-react';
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
