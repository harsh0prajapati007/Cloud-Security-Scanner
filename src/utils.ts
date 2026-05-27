import { CloudConnection } from "./types";

export function exportScanToCSV(scan: any) {
  if (!scan) return;
  
  const headers = ["Finding ID", "Vulnerability Title", "Risk Level", "Asset Resource", "Checked Property Log", "Expected Safe Compliance Baseline", "Details / Description"];
  const rows = scan.findings.map((f: any) => [
    f.id,
    f.title,
    f.risk,
    f.resource,
    f.checkedValue,
    f.expectedValue,
    f.description
  ]);

  const csvContent = "data:text/csv;charset=utf-8," 
    + [headers.join(","), ...rows.map((e: any) => e.map((val: string) => `"${val.replace(/"/g, '""')}"`).join(","))].join("\r\n");

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `CloudSecScanner_Report_${scan.cloudName}_${new Date(scan.timestamp).toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function generateLocalReportPDF(scan: any, connections: CloudConnection[] = []) {
  if (!scan) return;

  const findingRows = scan.findings.map((f: any) => {
    return `
      <tr style="border-bottom: 1px solid #2d3748;">
        <td style="padding: 10px; font-weight: 600; font-size: 11px; text-transform: uppercase; color: ${f.risk === 'critical' ? '#ef4444' : f.risk === 'high' ? '#f97316' : f.risk === 'medium' ? '#eab308' : '#3b82f6'}">
          [${f.risk}]
        </td>
        <td style="padding: 10px; text-align: left; font-size: 12px; font-weight: 500;">
          ${f.title}
        </td>
        <td style="padding: 10px; text-align: left; font-size: 11px; font-family: monospace; color: #38bdf8;">
          ${f.resource}
        </td>
        <td style="padding: 10px; text-align: left; font-size: 11px; color: #a1a1aa;">
          ${f.checkedValue} ➜ ${f.expectedValue}
        </td>
      </tr>
    `;
  }).join("");

  const htmlContent = `
    <html>
      <head>
        <title>Cloud Intelligence Security Scanner Compliance Audit</title>
        <style>
          body { font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #0d1527; color: #f1f5f9; padding: 40px; margin: 0; }
          .header { border-bottom: 2px solid #06b6d4; padding-bottom: 20px; margin-bottom: 30px; }
          .title { font-size: 26px; font-weight: 700; color: #06b6d4; text-transform: uppercase; margin: 0; letter-spacing: 0.5px; }
          .meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; background-color: #111e35; padding: 15px; border-radius: 6px; border: 1px solid #1e293b; margin-bottom: 40px; }
          .meta-item { font-size: 12px; }
          .meta-label { color: #64748b; text-transform: uppercase; font-size: 10px; font-weight: 600; margin-bottom: 4px; }
          .meta-val { font-weight: bold; color: #cbd5e1; }
          .score-card { float: right; background: #111e35; border: 2px solid #06b6d4; width: 120px; height: 120px; padding: 10px; border-radius: 50%; text-align: center; }
          .score-val { font-size: 42px; font-weight: bold; color: #22c55e; margin-top: 10px; }
          .score-lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 600; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; background-color: #111e35; border-radius: 6px; overflow: hidden; }
          th { background-color: #1e293b; color: #e2e8f0; font-size: 11px; font-weight: 600; text-transform: uppercase; padding: 12px; text-align: left; border-bottom: 1px solid #334155; }
          .footer { margin-top: 50px; font-size: 11px; color: #64748b; border-top: 1px solid #1e293b; padding-top: 15px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <div style="float: left;">
            <p style="margin: 0; font-size: 11px; font-weight: bold; letter-spacing: 1.5px; text-transform: uppercase; color: #64748b;">Cloud Security compliance Report</p>
            <h1 class="title">CloudSecScanner Compliance Audit</h1>
          </div>
          <div class="score-card">
            <div class="score-val">${scan.score}</div>
            <div class="score-lbl">Security Score</div>
          </div>
          <div style="clear: both;"></div>
        </div>

        <div class="meta-grid">
          <div class="meta-item">
            <div class="meta-label">Cloud Target Account ID</div>
            <div class="meta-val">${scan.cloudName} (${scan.provider.toUpperCase()})</div>
          </div>
          <div class="meta-item">
            <div class="meta-label">Audit Timestamp</div>
            <div class="meta-val">${new Date(scan.timestamp).toUTCString()}</div>
          </div>
          <div class="meta-item">
            <div class="meta-label">Compliance Finding Overview</div>
            <div class="meta-val">
              <span style="color: #ef4444; font-weight: bold;">[${scan.tallies.critical} Critical]</span>
              <span style="color: #f97316; font-weight: bold;">[${scan.tallies.high} High]</span>
              <span style="color: #eab308;">[${scan.tallies.medium} Med]</span>
            </div>
          </div>
        </div>

        <h3 style="color: #f1f5f9; text-transform: uppercase; font-size: 14px; letter-spacing: 0.5px; border-left: 3px solid #06b6d4; padding-left: 10px; margin-bottom: 15px;">Active Security & Misconfiguration Vulnerability Findings</h3>
        <table>
          <thead>
            <tr>
              <th style="width: 12%;">Risk</th>
              <th style="width: 33%;">Security Vulnerability Title</th>
              <th style="width: 25%;">Target Asset Resource</th>
              <th style="width: 30%;">Logged Compliance Properties State</th>
            </tr>
          </thead>
          <tbody>
            ${findingRows}
          </tbody>
        </table>

        <div class="footer">
          <p>This report has been compiled and cataloged securely. System administrators must use administrative access to resolve core misconfigurations.</p>
          <p>Cloud Security Compliance Inspector Suite - v1.0.4 AI Enterprise Service Feed</p>
        </div>
      </body>
    </html>
  `;

  // Provide high-quality report layout print preview experience or self-contained HTML save template file triggers
  const blob = new Blob([htmlContent], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (!win) {
    // If pop-up is blocked, safely fall back by generating direct download links to the compliance audit record
    const link = document.createElement("a");
    link.href = url;
    link.download = `CloudSec_ComplianceAudit_${scan.cloudName}_${new Date(scan.timestamp).toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
