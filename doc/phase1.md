# Phase 1: Project Scaffolding & Configuration

This document provides a detailed walkthrough to configure the directories, initialize package managers, set up TypeScript config compilers, and environment baselines.

---

## 1. Directory Structure Setup

Run the following commands in your terminal to initialize the root structure:
```powershell
mkdir client
mkdir server
mkdir doc
```

Your workspace should now look like this:
```
/code-explainer
  /client
  /server
  /doc
```

---

## 2. Server Configuration

### 2.1 Dependency Installation
Navigate to the `/server` directory and initialize the node package:
```powershell
cd server
npm init -y
```

Install the required production and development dependencies:
```powershell
npm install express cors helmet dotenv node-fetch zod
npm install --save-dev typescript @types/express @types/cors @types/node @types/node-fetch ts-node-dev
```

### 2.2 TypeScript Configuration
Create `/server/tsconfig.json` to handle TypeScript compilation settings:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "moduleResolution": "node"
  },
  "include": ["src/**/*"]
}
```

### 2.3 Server Environment Config
Create `/server/.env` with local dev variables:
```env
PORT=5000
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=deepseek-coder:6.7b
```

Create `/server/.env.example` as a template for other environments:
```env
PORT=5000
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=deepseek-coder:6.7b
```

---

## 3. Client Configuration

### 3.1 Setup using Vite
Navigate back to the root directory and create the React+TypeScript project using Vite:
```powershell
cd ..
npx -y create-vite@latest client --template react-ts
```

### 3.2 Dynamic Tool Dependencies
Install required styling and editor tools inside `/client`:
```powershell
cd client
npm install @monaco-editor/react lucide-react
npm install -D tailwindcss postcss autoprefixer
```

### 3.3 Tailwind Configuration
Initialize Tailwind CSS setup:
```powershell
npx tailwindcss init -p
```

Update `/client/tailwind.config.js` to define our source folders and earthy color tokens:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        earth: {
          bg: '#121210',
          panel: '#1e1e1a',
          border: 'rgba(143, 153, 137, 0.15)',
          sage: '#8fa382',
          terracotta: '#c87d55',
          amber: '#dcb865',
          textMain: '#f5f5f0',
          textMuted: '#a3a89e'
        }
      }
    },
  },
  plugins: [],
}
```

---

## 4. Verification Check

To check that the tooling works:
1. In the `/server` folder, run `npm run dev` to verify `ts-node-dev` compiles without errors.
2. In the `/client` folder, run `npm run dev` to verify the Vite server spins up successfully.
