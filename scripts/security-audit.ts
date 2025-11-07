import { contractAuditService } from '../src/services/security/contractAuditService';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Script para executar auditoria de segurança dos contratos
 * 
 * Usage:
 *   npx ts-node scripts/security-audit.ts
 *   npx ts-node scripts/security-audit.ts --export
 *   npx ts-node scripts/security-audit.ts --contract WhaileRouter
 */

async function main() {
  const args = process.argv.slice(2);
  const shouldExport = args.includes('--export');
  const contractFilter = args.find(arg => arg.startsWith('--contract='))?.split('=')[1];

  console.log('🔐 ========================================');
  console.log('🔐 Whaile DEX - Security Audit');
  console.log('🔐 ========================================\n');

  try {
    if (contractFilter) {
      // Audit single contract
      console.log(`📊 Auditando contrato: ${contractFilter}\n`);
      const report = await contractAuditService.auditContract(contractFilter);
      
      printContractReport(report);
      
      if (shouldExport) {
        exportReport({ [contractFilter]: report });
      }
    } else {
      // Audit all contracts
      console.log('📊 Auditando todos os contratos...\n');
      const result = await contractAuditService.generateConsolidatedReport();
      
      printConsolidatedReport(result);
      
      if (shouldExport) {
        exportConsolidatedReport(result);
      }
    }
    
    console.log('\n✅ Auditoria concluída com sucesso!');
  } catch (error) {
    console.error('❌ Erro durante auditoria:', error);
    process.exit(1);
  }
}

function printContractReport(report: any) {
  console.log(`📄 Contrato: ${report.contractName}`);
  console.log(`🔒 Security Score: ${report.securityScore.toFixed(1)}/100`);
  console.log(`📊 Total Issues: ${report.totalIssues}`);
  console.log(`   🔴 Critical: ${report.criticalIssues}`);
  console.log(`   🟠 High: ${report.highIssues}`);
  console.log(`   🟡 Medium: ${report.mediumIssues}`);
  console.log(`   🔵 Low: ${report.lowIssues}`);
  console.log(`   🟢 Info: ${report.infoIssues}`);
  
  console.log('\n📋 Issues Encontrados:\n');
  
  report.issues.forEach((issue: any, index: number) => {
    const severityEmoji = {
      critical: '🔴',
      high: '🟠',
      medium: '🟡',
      low: '🔵',
      info: '🟢'
    }[issue.severity];
    
    const statusEmoji = {
      open: '⚠️',
      fixed: '✅',
      acknowledged: '👁️',
      'false-positive': '❌'
    }[issue.status];
    
    console.log(`${index + 1}. ${severityEmoji} ${statusEmoji} [${issue.id}] ${issue.title}`);
    console.log(`   Category: ${issue.category}`);
    console.log(`   Location: ${issue.location}`);
    console.log(`   ${issue.description}`);
    console.log(`   💡 Recommendation: ${issue.recommendation}`);
    if (issue.cwe) {
      console.log(`   CWE: ${issue.cwe}`);
    }
    console.log('');
  });
  
  if (report.recommendations.length > 0) {
    console.log('💡 Recomendações:\n');
    report.recommendations.forEach((rec: string, idx: number) => {
      console.log(`   ${idx + 1}. ${rec}`);
    });
  }
  
  console.log('\n⛽ Gas Analysis:');
  console.log(`   Average Cost: ${report.gasAnalysis.averageGasCost.toLocaleString()} gas`);
  if (report.gasAnalysis.optimizationOpportunities.length > 0) {
    console.log('   Optimizations:');
    report.gasAnalysis.optimizationOpportunities.forEach((opp: string) => {
      console.log(`     • ${opp}`);
    });
  }
}

function printConsolidatedReport(result: any) {
  console.log('╔════════════════════════════════════════╗');
  console.log('║    CONSOLIDATED SECURITY REPORT        ║');
  console.log('╚════════════════════════════════════════╝\n');
  
  console.log(`🔒 Overall Security Score: ${result.overallScore.toFixed(1)}/100`);
  console.log(`📊 Total Issues: ${result.totalIssues}`);
  console.log(`   🔴 Critical: ${result.criticalIssues}`);
  console.log(`   🟠 High: ${result.highIssues}`);
  
  if (result.criticalIssues > 0) {
    console.log('\n🚨 ATENÇÃO: Issues CRÍTICOS detectados!');
    console.log('⛔ NÃO FAZER DEPLOY EM MAINNET até resolver!');
  } else if (result.highIssues > 0) {
    console.log('\n⚠️ Issues HIGH detectados');
    console.log('📝 Resolver antes de mainnet deploy');
  } else if (result.overallScore >= 80) {
    console.log('\n✅ Sistema relativamente seguro');
    console.log('📝 Resolver issues MEDIUM antes de mainnet');
  }
  
  console.log('\n📊 Contratos Analisados:\n');
  
  result.reports.forEach((report: any, contractName: string) => {
    const scoreColor = report.securityScore >= 80 ? '🟢' :
                      report.securityScore >= 60 ? '🟡' :
                      report.securityScore >= 40 ? '🟠' : '🔴';
    
    console.log(`${scoreColor} ${contractName.padEnd(20)} Score: ${report.securityScore.toFixed(0)}/100 | Issues: ${report.totalIssues} (C:${report.criticalIssues} H:${report.highIssues} M:${report.mediumIssues})`);
  });
  
  console.log('\n🎯 System Recommendations:\n');
  result.systemRecommendations.forEach((rec: string, idx: number) => {
    console.log(`   ${idx + 1}. ${rec}`);
  });
}

function exportReport(reports: Record<string, any>) {
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `security-audit-${timestamp}.json`;
  const filepath = path.join(process.cwd(), 'audit-reports', filename);
  
  // Create directory if it doesn't exist
  const dir = path.dirname(filepath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  fs.writeFileSync(filepath, JSON.stringify(reports, null, 2));
  console.log(`\n📁 Relatório exportado: ${filepath}`);
}

function exportConsolidatedReport(result: any) {
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `security-audit-consolidated-${timestamp}.json`;
  const filepath = path.join(process.cwd(), 'audit-reports', filename);
  
  // Create directory if it doesn't exist
  const dir = path.dirname(filepath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  // Convert Map to Object for JSON serialization
  const reportData = {
    timestamp: new Date().toISOString(),
    overallScore: result.overallScore,
    totalIssues: result.totalIssues,
    criticalIssues: result.criticalIssues,
    highIssues: result.highIssues,
    systemRecommendations: result.systemRecommendations,
    contracts: Array.from(result.reports.entries()).map(([name, report]) => ({
      name,
      ...report
    }))
  };
  
  fs.writeFileSync(filepath, JSON.stringify(reportData, null, 2));
  console.log(`\n📁 Relatório consolidado exportado: ${filepath}`);
  
  // Also export markdown summary
  const mdFilename = `security-audit-summary-${timestamp}.md`;
  const mdFilepath = path.join(process.cwd(), 'audit-reports', mdFilename);
  
  const markdown = generateMarkdownSummary(result);
  fs.writeFileSync(mdFilepath, markdown);
  console.log(`📄 Resumo em Markdown exportado: ${mdFilepath}`);
}

function generateMarkdownSummary(result: any): string {
  const timestamp = new Date().toISOString();
  
  let md = `# 🔐 Whaile DEX Security Audit Summary\n\n`;
  md += `**Date:** ${timestamp}\n`;
  md += `**Overall Score:** ${result.overallScore.toFixed(1)}/100\n\n`;
  
  md += `## 📊 Executive Summary\n\n`;
  md += `- Total Issues: ${result.totalIssues}\n`;
  md += `- Critical: ${result.criticalIssues}\n`;
  md += `- High: ${result.highIssues}\n\n`;
  
  if (result.criticalIssues > 0) {
    md += `### 🚨 CRITICAL ALERT\n\n`;
    md += `**${result.criticalIssues} critical issues detected!**\n`;
    md += `DO NOT DEPLOY TO MAINNET until these are resolved.\n\n`;
  }
  
  md += `## 📋 Contracts Analyzed\n\n`;
  md += `| Contract | Score | Critical | High | Medium | Low | Info |\n`;
  md += `|----------|-------|----------|------|--------|-----|------|\n`;
  
  result.reports.forEach((report: any, contractName: string) => {
    md += `| ${contractName} | ${report.securityScore.toFixed(0)}/100 | ${report.criticalIssues} | ${report.highIssues} | ${report.mediumIssues} | ${report.lowIssues} | ${report.infoIssues} |\n`;
  });
  
  md += `\n## 🎯 System Recommendations\n\n`;
  result.systemRecommendations.forEach((rec: string, idx: number) => {
    md += `${idx + 1}. ${rec}\n`;
  });
  
  md += `\n## 📝 Detailed Reports\n\n`;
  md += `See individual contract reports in the JSON export for full details.\n`;
  
  return md;
}

main().catch(console.error);
