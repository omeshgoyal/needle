import { runSecurityAudit } from './security-audit';
import { runComplianceAudit } from './compliance-audit';
import { testRecommendationEngine } from './test-recommendation';
import { testElevenLabsService } from './test-elevenlabs';
import { runCoreLoopVerification } from './test-core-loop';

export async function runAllQATests(): Promise<{
  allPassed: boolean;
  summary: {
    security: boolean;
    compliance: boolean;
    coreLoop: boolean;
    beatPoint: boolean;
    elevenlabs: boolean;
  };
  details: Record<string, any>;
}> {
  console.log('================================================================');
  console.log('       NEEDLE COMPREHENSIVE QA, SECURITY & COMPLIANCE SUITE     ');
  console.log('================================================================\n');

  // 1. Security Audit
  console.log('--- [1/5] RUNNING SECURITY AUDIT ---');
  const secResults = runSecurityAudit();
  const secPassed = secResults.every((r) => r.passed);
  for (const r of secResults) {
    console.log(`  [${r.passed ? '✓ PASS' : '✗ FAIL'}] ${r.name}: ${r.details}`);
    if (r.findings.length > 0) {
      r.findings.forEach((f) => console.log(`      • ${f}`));
    }
  }

  // 2. Compliance Audit
  console.log('\n--- [2/5] RUNNING COMPETITION COMPLIANCE AUDIT ---');
  const compResults = runComplianceAudit();
  const compPassed = compResults.every((r) => r.passed);
  for (const r of compResults) {
    console.log(`  [${r.passed ? '✓ PASS' : '✗ FAIL'}] ${r.name}: ${r.details}`);
    if (r.findings.length > 0) {
      r.findings.forEach((f) => console.log(`      • ${f}`));
    }
  }

  // 3. Beat Point: Mood-based Discovery Engine
  console.log('\n--- [3/5] RUNNING BEAT POINT (MOOD DISCOVERY ENGINE) TEST ---');
  const beatResults = testRecommendationEngine();
  const beatPassed = beatResults.passed;
  for (const d of beatResults.details) {
    console.log(`  [${d.passed ? '✓ PASS' : '✗ FAIL'}] ${d.test}`);
    if (d.topAlbum) console.log(`      • Top Album: "${d.topAlbum}" (Score: ${d.topScore || d.score}%)`);
    if (d.explanation) console.log(`      • Sample Rationale: "${d.explanation.slice(0, 90)}..."`);
  }

  // 4. ElevenLabs Voice Narration
  console.log('\n--- [4/5] RUNNING ELEVENLABS VOICE NARRATION TEST ---');
  const elResults = await testElevenLabsService();
  const elPassed = elResults.passed;
  for (const d of elResults.details) {
    console.log(`  [${d.passed ? '✓ PASS' : '✗ FAIL'}] ${d.test}`);
    if (d.narrationPreview) console.log(`      • Narration: "${d.narrationPreview}"`);
    if (d.cacheStats) console.log(`      • Cache Telemetry: ${JSON.stringify(d.cacheStats)}`);
  }

  // 5. Core Loop (Discover -> Explore -> Listen -> Save -> Purchase)
  console.log('\n--- [5/5] RUNNING 5-STEP CORE LOOP VERIFICATION ---');
  const coreResults = await runCoreLoopVerification();
  const corePassed = coreResults.passed;
  for (const r of coreResults.results) {
    console.log(`  [${r.passed ? '✓ PASS' : '✗ FAIL'}] ${r.step} - ${r.name}`);
    console.log(`      • ${r.details}`);
  }

  const allPassed = secPassed && compPassed && beatPassed && elPassed && corePassed;

  console.log('\n================================================================');
  console.log(`VERIFICATION SUMMARY: ${allPassed ? 'ALL SUITES PASSED (100%)' : 'FAILURES DETECTED'}`);
  console.log(`  1. Security Audit:               ${secPassed ? 'PASS' : 'FAIL'}`);
  console.log(`  2. Competition Compliance:       ${compPassed ? 'PASS' : 'FAIL'}`);
  console.log(`  3. The ONE Beat Point (Mood):    ${beatPassed ? 'PASS' : 'FAIL'}`);
  console.log(`  4. ElevenLabs Narration & Cache: ${elPassed ? 'PASS' : 'FAIL'}`);
  console.log(`  5. 5-Step Core Loop End-to-End:  ${corePassed ? 'PASS' : 'FAIL'}`);
  console.log('================================================================\n');

  return {
    allPassed,
    summary: {
      security: secPassed,
      compliance: compPassed,
      beatPoint: beatPassed,
      elevenlabs: elPassed,
      coreLoop: corePassed,
    },
    details: {
      security: secResults,
      compliance: compResults,
      beatPoint: beatResults,
      elevenlabs: elResults,
      coreLoop: coreResults,
    }
  };
}

if (require.main === module) {
  runAllQATests().then((res) => {
    if (!res.allPassed) {
      process.exit(1);
    }
  });
}
