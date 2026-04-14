import fs from "node:fs";
import path from "node:path";

export const supportedExtensions = new Set([
  ".md",
  ".txt",
  ".json",
  ".html",
  ".yml",
  ".yaml",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
  ".css",
  ".sh"
]);

const ignoredNames = new Set([".git", "node_modules"]);

const fenceMap = {
  ".md": "md",
  ".txt": "text",
  ".json": "json",
  ".html": "html",
  ".yml": "yaml",
  ".yaml": "yaml",
  ".js": "js",
  ".mjs": "js",
  ".cjs": "js",
  ".ts": "ts",
  ".tsx": "tsx",
  ".jsx": "jsx",
  ".css": "css",
  ".sh": "bash"
};

function createFence(content) {
  const runs = content.match(/`+/g) ?? [];
  let longestRun = 0;

  for (const run of runs) {
    if (run.length > longestRun) {
      longestRun = run.length;
    }
  }

  return "`".repeat(Math.max(3, longestRun + 1));
}

export function usage() {
  return [
    "Usage: docs-to-context <file-or-directory> [...more] [options]",
    "",
    "Options:",
    "  -o, --output <file>  Write the bundle to a file instead of stdout",
    "      --root <path>    Override the base path used in bundle headings",
    "  -h, --help           Show this help message"
  ].join("\n");
}

export function parseArgs(argv) {
  const inputs = [];
  let output = null;
  let root = null;
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }

    if (arg === "-o" || arg === "--output") {
      if (index + 1 >= argv.length) {
        throw new Error(`Missing value for ${arg}`);
      }
      output = argv[index + 1];
      index += 1;
      continue;
    }

    if (arg === "--root") {
      if (index + 1 >= argv.length) {
        throw new Error("Missing value for --root");
      }
      root = argv[index + 1];
      index += 1;
      continue;
    }

    if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    }

    inputs.push(arg);
  }

  return { help, inputs, output, root };
}

function normalizeDisplayPath(filePath) {
  return filePath.split(path.sep).join("/");
}

function isWithin(targetPath, basePath) {
  const relative = path.relative(basePath, targetPath);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function findCommonBase(paths) {
  let commonPath = path.resolve(paths[0]);

  for (const currentPath of paths.slice(1)) {
    const resolved = path.resolve(currentPath);
    while (!isWithin(resolved, commonPath)) {
      const parentPath = path.dirname(commonPath);
      if (parentPath === commonPath) {
        return commonPath;
      }
      commonPath = parentPath;
    }
  }

  return commonPath;
}

function resolveInputEntry(input, cwd) {
  const absolutePath = path.resolve(cwd, input);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Input not found: ${input}`);
  }

  const stats = fs.statSync(absolutePath);
  return {
    absolutePath,
    rootPath: stats.isDirectory() ? absolutePath : path.dirname(absolutePath)
  };
}

function collectFilesFromPath(targetPath, bucket, seenPaths, ignoredPath) {
  const stats = fs.statSync(targetPath);

  if (stats.isFile()) {
    const extension = path.extname(targetPath).toLowerCase();
    if (!supportedExtensions.has(extension)) {
      return;
    }

    const realPath = fs.realpathSync.native(targetPath);
    if (seenPaths.has(realPath)) {
      return;
    }

    if (ignoredPath && path.resolve(targetPath) === ignoredPath) {
      return;
    }

    seenPaths.add(realPath);
    bucket.push(targetPath);
    return;
  }

  if (!stats.isDirectory()) {
    return;
  }

  const entries = fs.readdirSync(targetPath).sort((left, right) => left.localeCompare(right));
  for (const entry of entries) {
    if (ignoredNames.has(entry)) {
      continue;
    }
    collectFilesFromPath(path.join(targetPath, entry), bucket, seenPaths, ignoredPath);
  }
}

export function collectFiles(inputs, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const outputPath = options.output ? path.resolve(cwd, options.output) : null;
  const resolvedInputs = inputs.map((input) => resolveInputEntry(input, cwd));
  const files = [];
  const seenPaths = new Set();

  for (const entry of resolvedInputs) {
    collectFilesFromPath(entry.absolutePath, files, seenPaths, outputPath);
  }

  files.sort((left, right) => left.localeCompare(right));

  return {
    files,
    rootPath: options.root
      ? path.resolve(cwd, options.root)
      : findCommonBase(resolvedInputs.map((entry) => entry.rootPath))
  };
}

export function buildBundle(inputs, options = {}) {
  const { files, rootPath } = collectFiles(inputs, options);

  if (files.length === 0) {
    throw new Error("No supported files found in the provided inputs");
  }

  let markdown = "# Context Bundle\n\n";
  for (const filePath of files) {
    const relativePath = normalizeDisplayPath(path.relative(rootPath, filePath));
    const extension = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath, "utf8");
    const fence = createFence(content);

    markdown += `## ${relativePath}\n\n`;
    markdown += `${fence}${fenceMap[extension] ?? ""}\n${content}`;
    if (!content.endsWith("\n")) {
      markdown += "\n";
    }
    markdown += `${fence}\n\n`;
  }

  return { fileCount: files.length, markdown, rootPath };
}

export function writeBundle(markdown, outputPath, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const absoluteOutput = path.resolve(cwd, outputPath);
  fs.mkdirSync(path.dirname(absoluteOutput), { recursive: true });
  fs.writeFileSync(absoluteOutput, markdown);
  return absoluteOutput;
}

export function runCli(argv, options = {}) {
  const stdout = options.stdout ?? process.stdout;
  const stderr = options.stderr ?? process.stderr;
  const cwd = options.cwd ?? process.cwd();

  try {
    const args = parseArgs(argv);

    if (args.help) {
      stdout.write(`${usage()}\n`);
      return 0;
    }

    if (args.inputs.length === 0) {
      stderr.write(`${usage()}\n`);
      return 1;
    }

    const { fileCount, markdown } = buildBundle(args.inputs, {
      cwd,
      output: args.output,
      root: args.root
    });

    if (args.output) {
      const absoluteOutput = writeBundle(markdown, args.output, { cwd });
      stdout.write(`Wrote ${fileCount} files to ${absoluteOutput}\n`);
      return 0;
    }

    stdout.write(markdown);
    return 0;
  } catch (error) {
    stderr.write(`${error.message}\n`);
    return 1;
  }
}
