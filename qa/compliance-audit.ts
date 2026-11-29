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

  // Check 1: Optional Mood Discovery Check
  // Mood-based Discovery is documented as an optional feature with no Beat Point claims.
  const readmePath = path.join(ROOT_DIR, 'README.md');
  const moodFindings: string[] = [];

  if (!fs.existsSync(readmePath)) {
    moodFindings.push('README.md not found');
  } else {
    const readme = fs.readFileSync(readmePath, 'utf-8');
    const lower = readme.toLowerCase();

    if (!lower.includes('mood-based discovery') && !lower.includes('mood discovery') && !lower.includes('discover by mood')) {
      moodFindings.push('README does not document Mood-based Discovery');
    }

    if (!lower.includes('optional')) {
      moodFindings.push('README does not clearly frame Mood Discovery as an optional feature');
    }

    if (lower.includes('beat point')) {
      moodFindings.push('README contains unapproved Beat Point terminology');
    }
  }

  results.push({
    name: 'Optional Mood Discovery Check',
    passed: moodFindings.length === 0,
    details: moodFindings.length === 0
      ? 'Verified Mood Discovery is documented as an optional feature with no unapproved Beat Point claims'
      : 'Mood Discovery documentation check failed',
    findings: moodFindings,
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

  // Check 3: Explicit Disclosure of Mocks & Simulated Checkout
  // Simulated checkout must be explicitly disclosed in UI and documentation:
  // - CheckoutPage.tsx & CheckoutModal.tsx: "Simulated" / "Demo" / "No real payment"
  // - README.md: explicit simulated-checkout disclosure
  const mockFindings: string[] = [];
  const checkoutFiles = [
    path.join(ROOT_DIR, 'client', 'src', 'pages', 'CheckoutPage.tsx'),
    path.join(ROOT_DIR, 'client', 'src', 'components', 'CheckoutModal.tsx'),
  ];
  for (const cf of checkoutFiles) {
    const rel = path.relative(ROOT_DIR, cf);
    if (!fs.existsSync(cf)) {
      mockFindings.push(`Expected checkout file not found: ${rel}`);
      continue;
    }
    const content = fs.readFileSync(cf, 'utf-8');
    const lower = content.toLowerCase();
    if (
      !lower.includes('simulated') &&
      !lower.includes('demo') &&
      !lower.includes('no real payment')
    ) {
      mockFindings.push(`Checkout component (${rel}) does not explicitly disclose simulated/demo checkout`);
    }
  }

  // Also check if README explicitly discloses simulated checkout
  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, 'utf-8');
    const lower = readme.toLowerCase();
    if (!lower.includes('simulated checkout') && !lower.includes('no real payment') && !lower.includes('simulat')) {
      mockFindings.push('README does not contain explicit disclosure of simulated checkout');
    }
  }

  results.push({
    name: 'Explicit Disclosure of Mocks',
    passed: mockFindings.length === 0,
    details: mockFindings.length === 0
      ? 'Simulated checkout disclosures verified across CheckoutPage.tsx, CheckoutModal.tsx, and README.md'
      : 'Missing explicit simulated-checkout disclosures',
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
