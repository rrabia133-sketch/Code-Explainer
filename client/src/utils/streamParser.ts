import type { ExplanationStep, VisualizationFrame } from '../features/explanation/types/explanation.types';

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
      const match = line.match(/^\s*[*-\d.\s]*LINE\s+(\d+)\s*:\s*(.+)$/i);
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
        const stepMatch = parts[0].match(/\d+/);
        const lineMatch = parts[1].match(/\d+/);
        const stepNum = stepMatch ? parseInt(stepMatch[0], 10) : NaN;
        const lineNum = lineMatch ? parseInt(lineMatch[0], 10) : NaN;
        
        const stackStr = parts[2].replace(/STACK:/i, '').trim();
        const callStack = stackStr ? stackStr.split(',').map((f) => ({
          functionName: f.trim(),
          line: lineNum
        })) : [];

        const varsStr = parts[3].replace(/VARS:/i, '').trim();
        const variables = varsStr ? varsStr.split(',').map((v) => {
          const [eqPart, typePart] = v.split('(');
          if (!eqPart) return { name: '', value: 'undefined', type: 'any' };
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
