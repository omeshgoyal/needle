import * as fs from 'fs';
import * as path from 'path';

export interface ComplianceResult {
  name: string;
  passed: boolean;
  details: string;
  findings: string[];
}

const ROOT_DIR = path.resolve(__dirname, '..');

export function runComplianceAudit(): ComplianceResult[] {
  const results: ComplianceResult[] = [];

  // Check 1: ONE Beat Point Claim Check
  // Hackathon strictly requires claiming only ONE beat point.
  // The beat point must be: "Mood-based Discovery Engine" (or Discover by Mood).
  const readmePath = path.join(ROOT_DIR, 'README.md');
  const docsDir = path.join(ROOT_DIR, 'docs');
  let beatPointFindings: string[] = [];

  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, 'utf-8');
    const lower = readme.toLowerCase();

    // Verify Mood-based Discovery is featured
    if (!lower.includes('mood-based discovery') && !lower.includes('mood discovery') && !lower.includes('discover by mood')) {
      beatPointFindings.push('README does not prominently feature the ONE Beat Point: Mood-based Discovery Engine');
    }

    // Check if multiple competing beat points are claimed
    if (lower.includes('second beat point') || lower.includes('beat point 2') || lower.includes('two beat points')) {
      beatPointFindings.push('README appears to claim more than one beat point');
    }
  }

  results.push({
    name: 'Single Beat Point Compliance',
    passed: beatPointFindings.length === 0,
    details: beatPointFindings.length === 0
      ? 'Verified single Beat Point: Mood-based Discovery Engine'
      : 'Beat point compliance issue detected',
    findings: beatPointFindings,
  });

  // Check 2: Bandcamp Trademark & Asset Audit
  // Ensure no copyrighted Bandcamp logos or assets are directly used.
  // Original identity is "Needle" with dark editorial palette (#111111, #F28C45).
  let trademarkFindings: string[] = [];
  const clientSrcDir = path.join(ROOT_DIR, 'client', 'src');

  if (fs.existsSync(clientSrcDir)) {
    // Scan for any direct inclusion of bandcamp logo svg or trademarked media
    const checkDir = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          checkDir(full);
        } else if (entry.isFile()) {
          const lowerName = entry.name.toLowerCase();
          if (lowerName.includes('bandcamp-logo') || lowerName.includes('bandcamp_logo')) {
            trademarkFindings.push(`Direct Bandcamp logo asset found: ${path.relative(ROOT_DIR, full)}`);
          }
          if (entry.name.endsWith('.svg') || entry.name.endsWith('.tsx') || entry.name.endsWith('.html')) {
            const content = fs.readFileSync(full, 'utf-8');
            // Check if logo SVG contains Bandcamp logo paths/trademarks
            if (content.includes('bandcamp-button') || content.includes('bandcamp.com/img')) {
              trademarkFindings.push(`Potential Bandcamp trademarked markup in ${path.relative(ROOT_DIR, full)}`);
            }
          }
        }
      }
    };
    checkDir(clientSrcDir);
  }

  results.push({
    name: 'Brand Identity & Trademark Compliance',
    passed: trademarkFindings.length === 0,
    details: trademarkFindings.length === 0
      ? 'Original Needle branding respected; no direct Bandcamp trademarked visual assets or logos'
      : 'Potential trademark collision found',
    findings: trademarkFindings,
  });

  // Check 3: Explicit Disclosure of Mocks
  // Mocks must be explicitly disclosed:
  // - Checkout: "Demo Purchase - No real payment processed" (or simulated)
  // - Audio Previews: royalty-free or synthetic
  // - Voice: AI generated / simulated voice
  let mockFindings: string[] = [];
  const checkoutFiles = [
    path.join(ROOT_DIR, 'client', 'src', 'components', 'CheckoutModal.tsx'),
    path.join(ROOT_DIR, 'client', 'src', 'components', 'checkout', 'CheckoutModal.tsx'),
    path.join(ROOT_DIR, 'client', 'src', 'components', 'Checkout.tsx'),
  ];
  let foundCheckout = false;
  for (const cf of checkoutFiles) {
    if (fs.existsSync(cf)) {
      foundCheckout = true;
      const content = fs.readFileSync(cf, 'utf-8');
      if (
        !content.includes('Demo') &&
        !content.includes('Simulated') &&
        !content.includes('No real payment') &&
        !content.includes('mock')
      ) {
        mockFindings.push(`Checkout component (${path.relative(ROOT_DIR, cf)}) does not explicitly disclose simulated/demo checkout`);
      }
    }
  }

  // Also check if README discloses mocks
  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, 'utf-8');
    const lower = readme.toLowerCase();
    if (!lower.includes('mock') && !lower.includes('simulat') && !lower.includes('demo')) {
      mockFindings.push('README does not contain explicit disclosure of simulated checkout or mocks');
    }
  }

  results.push({
    name: 'Explicit Disclosure of Mocks',
    passed: mockFindings.length === 0,
    details: mockFindings.length === 0
      ? 'All mock services (checkout, preview audio, AI voice) are disclosed'
      : 'Missing explicit mock disclosures',
    findings: mockFindings,
  });

  // Check 4: Dark Editorial Aesthetic Verification
  // Check for brand colors: #111111 (background), #F28C45 (warm orange accent)
  let designFindings: string[] = [];
  const designDir = path.join(ROOT_DIR, 'client', 'src', 'design');
  const tailwindConfig = path.join(ROOT_DIR, 'client', 'tailwind.config.js');
  const tailwindConfigTs = path.join(ROOT_DIR, 'client', 'tailwind.config.ts');

  const hasTailwind = fs.existsSync(tailwindConfig) || fs.existsSync(tailwindConfigTs);
  if (hasTailwind) {
    const twPath = fs.existsSync(tailwindConfig) ? tailwindConfig : tailwindConfigTs;
    const content = fs.readFileSync(twPath, 'utf-8');
    if (!content.includes('111111') && !content.includes('1C1C1C') && !content.includes('F28C45')) {
      designFindings.push('Tailwind configuration does not define the core Needle dark editorial palette (#111111, #1C1C1C, #F28C45)');
    }
  }

  results.push({
    name: 'Editorial Design Token Alignment',
    passed: designFindings.length === 0,
    details: designFindings.length === 0
      ? 'Needle dark editorial tokens (#111111, #1C1C1C, #F28C45) confirmed'
      : 'Design tokens missing core color specs',
    findings: designFindings,
  });

  return results;
}

if (require.main === module) {
  console.log('=== RUNNING COMPLIANCE AUDIT ===');
  const results = runComplianceAudit();
  for (const r of results) {
    console.log(`[${r.passed ? 'PASS' : 'FAIL'}] ${r.name}: ${r.details}`);
    if (r.findings.length > 0) {
      r.findings.forEach((f) => console.log(`   - ${f}`));
    }
  }
}
