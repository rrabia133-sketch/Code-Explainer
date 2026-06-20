import React from 'react';
import type { ExplanationStep } from '../types/explanation.types';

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
          className="p-4 rounded-xl border border-earth-border/60 border-l-4 border-l-earth-sage/60 bg-[#fdfdfd] hover:bg-[#f7f6f0] hover:border-l-earth-sage hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-earth-sage/10 text-earth-sage uppercase tracking-wider font-mono">
              Line {step.line}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-earth-terracotta/10 text-earth-terracotta uppercase tracking-wider font-mono">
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
