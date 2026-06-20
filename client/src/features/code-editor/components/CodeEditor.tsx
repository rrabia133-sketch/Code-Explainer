import React from 'react';
import Editor from '@monaco-editor/react';
import type { Monaco } from '@monaco-editor/react';

interface CodeEditorProps {
  code: string;
  onChange: (value: string) => void;
  language: string;
  activeLine?: number;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  code,
  onChange,
  language,
  activeLine,
}) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editorRef = React.useRef<any>(null);
  const monacoRef = React.useRef<Monaco | null>(null);
  const decorationsRef = React.useRef<string[]>([]);

  // Apply visual highlight indicator to the line matching the currently hovered explanation or running trace step
  React.useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const newDecorations = activeLine
      ? [
          {
            range: new monaco.Range(activeLine, 1, activeLine, 1),
            options: {
              isWholeLine: true,
              className: 'bg-[rgba(143,153,137,0.18)] border-l-4 border-[#526649]',
            },
          },
        ]
      : [];

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);

    if (activeLine) {
      editor.revealLineInCenterIfOutsideViewport(activeLine);
    }
  }, [activeLine]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    editor.updateOptions({
      fontFamily: 'Fira Code, monospace',
      fontSize: 14,
      lineHeight: 22,
      minimap: { enabled: false },
      scrollbar: { vertical: 'hidden', horizontal: 'hidden' },
      lineNumbersMinChars: 3,
      padding: { top: 16, bottom: 16 }
    });
  };

  return (
    <div className="w-full h-full glass-panel overflow-hidden relative flex flex-col">
      <div className="px-4 py-3 border-b border-[var(--border-color)] bg-[rgba(143,153,137,0.05)] flex items-center justify-between">
        <span className="text-sm font-semibold tracking-wide text-[var(--color-sage)] uppercase">
          Source Editor
        </span>
      </div>
      <div className="flex-1 w-full relative">
        <Editor
          height="100%"
          language={language}
          theme="light"
          value={code}
          onChange={(val) => onChange(val || '')}
          onMount={handleEditorDidMount}
          options={{
            renderLineHighlight: 'all',
            selectOnLineNumbers: true
          }}
        />
      </div>
    </div>
  );
};
