interface MetroRequireContext {
  keys(): string[];
  (id: string): number | string | { uri?: string; default?: number | string };
}

interface Require {
  context(
    directory: string,
    useSubdirectories?: boolean,
    regExp?: RegExp,
  ): MetroRequireContext;
}

interface NodeRequire {
  context(
    directory: string,
    useSubdirectories?: boolean,
    regExp?: RegExp,
  ): MetroRequireContext;
}
