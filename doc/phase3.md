# Phase 3: Frontend Foundation & Monaco Editor

This document outlines setting up the React styling context, integrating the Monaco Editor client, and constructing the structural layout.

---

## 1. CSS Theme Setup

Configure `/client/src/styles/index.css` to build our custom dark earthy theme, ensuring consistent color values and panel variables.

```css
@import 'tailwindcss/base';
@import 'tailwindcss/components';
@import 'tailwindcss/utilities';

@layer base {
  :root {
    --bg-primary: #121210;
    --bg-secondary: #1e1e1a;
    --border-color: rgba(143, 153, 137, 0.15);
    
    --color-text-main: #f5f5f0;
    --color-text-muted: #a3a89e;
    
    --color-sage: #8fa382;
    --color-terracotta: #c87d55;
    --color-amber: #dcb865;
  }
}

body {
  background-color: var(--bg-primary);
  color: var(--color-text-main);
  font-family: 'Inter', sans-serif;
  overflow-x: hidden;
}

/* Panel Containers styling */
.glass-panel {
  background: rgba(30, 30, 26, 0.7);
  backdrop-filter: blur(8px);
  border: 1px solid var(--border-color);
  border-radius: 12px;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: var(--border-color);
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
```

---

## 2. Dynamic Language Config

Create `/client/src/features/code-editor/config/languages.ts` containing the registry metadata. Adding languages in the future requires editing only this dictionary, not client component code.

```typescript
export interface LanguageConfig {
  id: string;
  name: string;
  monacoId: string;
  extension: string;
  defaultSnippet: string;
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  {
    id: 'javascript',
    name: 'JavaScript',
    monacoId: 'javascript',
    extension: '.js',
    defaultSnippet: `// Simple summation loop\nconst numbers = [10, 20, 30];\nlet sum = 0;\nfor (let num of numbers) {\n  sum += num;\n}\nconsole.log(sum);`
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    monacoId: 'typescript',
    extension: '.ts',
    defaultSnippet: `// TypeScript typed example\ninterface User {\n  name: string;\n  age: number;\n}\nconst user: User = { name: "Alice", age: 25 };\nconsole.log(user.name);`
  },
  {
    id: 'python',
    name: 'Python',
    monacoId: 'python',
    extension: '.py',
    defaultSnippet: `# Python loop\nnumbers = [1, 2, 3]\ntotal = 0\nfor n in numbers:\n    total += n\nprint(total)`
  },
  {
    id: 'java',
    name: 'Java',
    monacoId: 'java',
    extension: '.java',
    defaultSnippet: `// Java Class\npublic class Main {\n    public static void main(String[] args) {\n        int x = 5;\n        System.out.println(x);\n    }\n}`
  },
  {
    id: 'cpp',
    name: 'C++',
    monacoId: 'cpp',
    extension: '.cpp',
    defaultSnippet: `// C++ loop\n#include <iostream>\nusing namespace std;\nint main() {\n    int sum = 0;\n    for(int i = 0; i < 5; ++i) {\n        sum += i;\n    }\n    return 0;\n}`
  }
];
```

---

## 3. Editor UI Component

Create `/client/src/features/code-editor/components/CodeEditor.tsx` wrapping Monaco Editor. It hooks up value states, formatting, and mounts themes.

```tsx
import React from 'react';
import Editor, { Monaco } from '@monaco-editor/react';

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
              className: 'bg-[rgba(143,153,137,0.15)] border-l-4 border-[#8fa382]',
            },
          },
        ]
      : [];

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);

    if (activeLine) {
      editor.revealLineInCenterIfOutsideViewport(activeLine);
    }
  }, [activeLine]);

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
      <div className="px-4 py-3 border-b border-[var(--border-color)] bg-[rgba(30,30,26,0.3)] flex items-center justify-between">
        <span className="text-sm font-semibold tracking-wide text-[var(--color-sage)] uppercase">
          Source Editor
        </span>
      </div>
      <div className="flex-1 w-full relative">
        <Editor
          height="100%"
          language={language}
          theme="vs-dark"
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
```

---

## 4. Main Framework Layout

Create `/client/src/App.tsx` defining the main grid panels. It handles the layout structure before inserting logic.

```tsx
import React, { useState } from 'react';
import { CodeEditor } from './features/code-editor/components/CodeEditor';
import { SUPPORTED_LANGUAGES } from './features/code-editor/config/languages';

export default function App() {
  const [selectedLang, setSelectedLang] = useState(SUPPORTED_LANGUAGES[0]);
  const [code, setCode] = useState(selectedLang.defaultSnippet);
  const [hoveredLine, setHoveredLine] = useState<number | undefined>(undefined);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const found = SUPPORTED_LANGUAGES.find(l => l.id === e.target.value);
    if (found) {
      setSelectedLang(found);
      setCode(found.defaultSnippet);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-earth-bg text-earth-textMain">
      {/* Header toolbar */}
      <header className="px-8 py-4 border-b border-earth-border flex items-center justify-between bg-earth-panel">
        <h1 className="text-xl font-bold tracking-tight text-earth-sage">
          Code Explainer & Visualizer
        </h1>
        <div className="flex items-center space-x-3">
          <label className="text-xs text-earth-textMuted font-medium uppercase">Language:</label>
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
      </header>

      {/* Primary Layout Splitter */}
      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-5 gap-6 overflow-hidden">
        {/* Left column - Code editor */}
        <div className="lg:col-span-3 h-[500px] lg:h-full">
          <CodeEditor
            code={code}
            onChange={setCode}
            language={selectedLang.monacoId}
            activeLine={hoveredLine}
          />
        </div>

        {/* Right column - Explanation & Trace */}
        <div className="lg:col-span-2 flex flex-col space-y-6">
          <div className="glass-panel flex-1 p-6 flex flex-col">
            <span className="text-sm font-semibold tracking-wide text-earth-sage uppercase mb-4">
              Explanation
            </span>
            <div className="text-earth-textMuted italic text-sm">
              Code explanations will stream in here...
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
```
