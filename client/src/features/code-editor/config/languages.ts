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
    defaultSnippet: `// Simple summation loop
const numbers = [10, 20, 30];
let sum = 0;
for (let num of numbers) {
  sum += num;
}
console.log(sum);`
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    monacoId: 'typescript',
    extension: '.ts',
    defaultSnippet: `// TypeScript typed example
interface User {
  name: string;
  age: number;
}
const user: User = { name: "Alice", age: 25 };
console.log(user.name);`
  },
  {
    id: 'python',
    name: 'Python',
    monacoId: 'python',
    extension: '.py',
    defaultSnippet: `# Python loop
numbers = [1, 2, 3]
total = 0
for n in numbers:
    total += n
print(total)`
  },
  {
    id: 'java',
    name: 'Java',
    monacoId: 'java',
    extension: '.java',
    defaultSnippet: `// Java Class
public class Main {
    public static void main(String[] args) {
        int x = 5;
        System.out.println(x);
    }
}`
  },
  {
    id: 'cpp',
    name: 'C++',
    monacoId: 'cpp',
    extension: '.cpp',
    defaultSnippet: `// C++ loop
#include <iostream>
using namespace std;
int main() {
    int sum = 0;
    for(int i = 0; i < 5; ++i) {
        sum += i;
    }
    return 0;
}`
  }
];
