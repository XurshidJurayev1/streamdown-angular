import type { Element, ElementContent } from 'hast';

/** Information extracted about a code block. */
export interface CodeInfo {
  /** Raw code text (all text nodes concatenated). */
  code: string;
  /** Language identifier (lowercase), e.g. `'ts'`. Defaults to `'text'` if not found. */
  language: string;
}

/**
 * Finds the inner `<code>` in a `<pre>` HAST element and extracts the language and raw code.
 *
 * The language is taken from the value starting with `language-...` in the `<code>`'s
 * `className` (e.g. `language-ts` → `ts`). Returns `'text'` if not found.
 * The code is built by concatenating all descendant text nodes of the `<code>`.
 */
export function extractCodeInfo(pre: Element): CodeInfo {
  const codeEl = findCodeElement(pre);
  const source = codeEl ?? pre;

  return {
    code: collectText(source),
    language: extractLanguage(codeEl),
  };
}

/** Converts a language name to a file extension (for the download button). Defaults to `'txt'`. */
export function languageToExtension(lang: string): string {
  return LANGUAGE_EXTENSIONS[lang.toLowerCase()] ?? 'txt';
}

// ── internal ─────────────────────────────────────────────────────────────────

/** Finds the first `<code>` element among the direct children of `<pre>`. */
function findCodeElement(pre: Element): Element | undefined {
  for (const child of pre.children) {
    if (child.type === 'element' && child.tagName === 'code') {
      return child;
    }
  }
  return undefined;
}

/** Finds `language-XXX` in the `<code>`'s className and returns `XXX` (lowercase). */
function extractLanguage(codeEl: Element | undefined): string {
  const className = codeEl?.properties?.['className'];
  const classes = Array.isArray(className)
    ? className.map(String)
    : typeof className === 'string'
      ? className.split(/\s+/)
      : [];

  for (const cls of classes) {
    if (cls.startsWith('language-')) {
      const lang = cls.slice('language-'.length).trim().toLowerCase();
      if (lang) {
        return lang;
      }
    }
  }
  return 'text';
}

/** Recursively concatenates all text nodes under an element. */
function collectText(node: Element): string {
  let out = '';
  const walk = (children: readonly ElementContent[]): void => {
    for (const child of children) {
      if (child.type === 'text') {
        out += child.value;
      } else if (child.type === 'element') {
        walk(child.children);
      }
    }
  };
  walk(node.children);
  return out;
}

/** Language → extension table. */
const LANGUAGE_EXTENSIONS: Record<string, string> = {
  ts: 'ts',
  typescript: 'ts',
  tsx: 'tsx',
  js: 'js',
  javascript: 'js',
  jsx: 'jsx',
  json: 'json',
  html: 'html',
  css: 'css',
  scss: 'scss',
  sass: 'sass',
  less: 'less',
  python: 'py',
  py: 'py',
  ruby: 'rb',
  rb: 'rb',
  go: 'go',
  rust: 'rs',
  rs: 'rs',
  java: 'java',
  kotlin: 'kt',
  kt: 'kt',
  swift: 'swift',
  c: 'c',
  cpp: 'cpp',
  'c++': 'cpp',
  csharp: 'cs',
  cs: 'cs',
  php: 'php',
  shell: 'sh',
  bash: 'sh',
  sh: 'sh',
  zsh: 'sh',
  yaml: 'yaml',
  yml: 'yml',
  toml: 'toml',
  xml: 'xml',
  sql: 'sql',
  markdown: 'md',
  md: 'md',
  text: 'txt',
};
