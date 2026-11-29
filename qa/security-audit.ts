import * as fs from 'fs';
import * as path from 'path';

export interface AuditResult {
  name: string;
  passed: boolean;
  details: string;
  findings: string[];
}

const ROOT_DIR = path.resolve(__dirname, '..');

// Regex patterns to detect potential secrets / keys
const SECRET_PATTERNS = [
  { name: 'Hex API Key', regex: /['"][0-9a-fA-F]{32,64}['"]/ },
  { name: 'Base64 Secret', regex: /['"][A-Za-z0-9+/]{40,}={0,2}['"]/ },
  { name: 'ElevenLabs API Key', regex: /xi-[a-zA-Z0-9]{32,64}/ },
  { name: 'OpenAI Secret Key', regex: /sk-[a-zA-Z0-9]{20,60}/ },
  { name: 'Render API Key', regex: /rnd_[a-zA-Z0-9]{20,60}/ },
  { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/ },
  { name: 'Bearer Token', regex: /Bearer\s+[a-zA-Z0-9\-_=.]{20,}/ },
];

// Files and directories to ignore during scan
const IGNORED_PATHS = [
  'node_modules',
  '.git',
  'dist',
  'build',
  'package-lock.json',
  '.DS_Store',
  '.cache',
];

function getAllFiles(dirPath: string, fileList: string[] = []): string[] {
  if (!fs.existsSync(dirPath)) return fileList;
  const items = fs.readdirSync(dirPath);

  for (const item of items) {
    if (IGNORED_PATHS.includes(item)) continue;
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      getAllFiles(fullPath, fileList);
    } else {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

export function runSecurityAudit(): AuditResult[] {
  const results: AuditResult[] = [];

  // Check 1: .gitignore exists and properly configured
  const gitignorePath = path.join(ROOT_DIR, '.gitignore');
  const gitignorePassed = fs.existsSync(gitignorePath);
  let gitignoreFindings: string[] = [];
  if (!gitignorePassed) {
    gitignoreFindings.push('Missing .gitignore in needle root directory');
  } else {
    const gitignoreContent = fs.readFileSync(gitignorePath, 'utf-8');
    const requiredPatterns = ['.env', 'node_modules', 'dist'];
    for (const pat of requiredPatterns) {
      if (!gitignoreContent.includes(pat)) {
        gitignoreFindings.push(`Missing pattern in .gitignore: ${pat}`);
      }
    }
  }
  results.push({
    name: 'Gitignore Verification',
    passed: gitignoreFindings.length === 0,
    details: gitignoreFindings.length === 0 ? '.gitignore covers .env, node_modules, and dist' : 'Issues found in .gitignore',
    findings: gitignoreFindings,
  });

  // Check 2: No .env committed in repository
  const envFiles = [
    path.join(ROOT_DIR, '.env'),
    path.join(ROOT_DIR, 'server', '.env'),
    path.join(ROOT_DIR, 'client', '.env'),
    path.join(ROOT_DIR, 'client', '.env.local'),
  ];
  const leakedEnvFiles = envFiles.filter((p) => fs.existsSync(p));
  results.push({
    name: 'Committed .env Check',
    passed: leakedEnvFiles.length === 0,
    details: leakedEnvFiles.length === 0 ? 'No active .env file present in tracked areas' : 'Active .env file found that could leak secrets',
    findings: leakedEnvFiles.map((p) => `Active env file found at: ${path.relative(ROOT_DIR, p)}`),
  });

  // Check 3: .env.example exists and contains no live secrets
  const envExamplePath = path.join(ROOT_DIR, '.env.example');
  const serverEnvExample = path.join(ROOT_DIR, 'server', '.env.example');
  const hasExample = fs.existsSync(envExamplePath) || fs.existsSync(serverEnvExample);
  let exampleFindings: string[] = [];
  if (!hasExample) {
    exampleFindings.push('Missing .env.example file');
  } else {
    const p = fs.existsSync(envExamplePath) ? envExamplePath : serverEnvExample;
    const content = fs.readFileSync(p, 'utf-8');
    // Check if it has suspicious real-looking keys
    if (content.includes('xi-') || content.includes('sk-')) {
      exampleFindings.push('.env.example appears to contain live secret keys rather than placeholders');
    }
  }
  results.push({
    name: 'Environment Variable Example Template',
    passed: exampleFindings.length === 0,
    details: hasExample ? '.env.example template exists without raw secrets' : 'Missing .env.example',
    findings: exampleFindings,
  });

  // Check 4: Client bundle secret isolation
  const clientDir = path.join(ROOT_DIR, 'client');
  const clientFiles = getAllFiles(clientDir);
  const clientSecretFindings: string[] = [];

  for (const file of clientFiles) {
    if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.html')) {
      const content = fs.readFileSync(file, 'utf-8');
      if (content.includes('ELEVENLABS_API_KEY') || content.includes('process.env.ELEVENLABS_API_KEY')) {
        clientSecretFindings.push(`Frontend file references ELEVENLABS_API_KEY: ${path.relative(ROOT_DIR, file)}`);
      }
      if (content.includes('RENDER_API_KEY')) {
        clientSecretFindings.push(`Frontend file references RENDER_API_KEY: ${path.relative(ROOT_DIR, file)}`);
      }
    }
  }
  results.push({
    name: 'Client-Side Secret Isolation',
    passed: clientSecretFindings.length === 0,
    details: clientSecretFindings.length === 0 ? 'No backend secret variables referenced in client-side code' : 'Frontend secret exposure detected',
    findings: clientSecretFindings,
  });

  // Check 5: Secret pattern scan in all code files
  const allFiles = getAllFiles(ROOT_DIR);
  const secretHits: string[] = [];

  for (const file of allFiles) {
    // Only check source files and docs, skip package-lock, binary, markdown docs that explain key usage
    if (file.endsWith('.ts') || file.endsWith('.js') || file.endsWith('.json') && !file.includes('package-lock')) {
      const content = fs.readFileSync(file, 'utf-8');
      for (const pattern of SECRET_PATTERNS) {
        // Exclude dummy placeholders like "your_api_key_here" or "21m00Tcm4TlvDq8ikWAM" (public Rachel voice id)
        const match = content.match(pattern.regex);
        if (match && !content.includes('your_') && !content.includes('test_') && !match[0].includes('21m00Tcm4TlvDq8ikWAM')) {
          secretHits.push(`Potential secret (${pattern.name}) matched in ${path.relative(ROOT_DIR, file)}`);
        }
      }
    }
  }
  results.push({
    name: 'Source Code Secret Leak Scan',
    passed: secretHits.length === 0,
    details: secretHits.length === 0 ? 'No raw credentials or secrets detected in source code' : 'Potential credentials detected',
    findings: secretHits,
  });

  return results;
}

if (require.main === module) {
  console.log('=== RUNNING SECURITY AUDIT ===');
  const results = runSecurityAudit();
  for (const r of results) {
    console.log(`[${r.passed ? 'PASS' : 'FAIL'}] ${r.name}: ${r.details}`);
    if (r.findings.length > 0) {
      r.findings.forEach((f) => console.log(`   - ${f}`));
    }
  }
}
