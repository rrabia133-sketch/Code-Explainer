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
