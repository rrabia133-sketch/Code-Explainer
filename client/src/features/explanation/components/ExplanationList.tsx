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
