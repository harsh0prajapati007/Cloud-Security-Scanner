import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini SDK with User-Agent telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const app = express();
const PORT = 3000;

app.use(express.json());

// Multi-Cloud scan databases & threat assessment profiles
interface CloudConnection {
  id: string;
  provider: "aws" | "gcp" | "azure";
  name: string;
  credentials: Record<string, string>;
  connectedAt: string;
}

interface ScanResult {
  id: string;
  cloudName: string;
  provider: "aws" | "gcp" | "azure";
  timestamp: string;
  score: number;
  tallies: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  findings: Finding[];
}

interface Finding {
  id: string;
  provider?: "aws" | "gcp" | "azure";
  category: "iam" | "storage" | "network" | "logging" | "encryption";
  title: string;
  description: string;
  resource: string;
  risk: "critical" | "high" | "medium" | "low";
  checkedValue: string;
  expectedValue: string;
}

// In-memory data store for live preview persistence
const mockUsers = new Map<string, string>(); // username -> passwordHash
const cloudConnections: CloudConnection[] = [];
const scanHistories: ScanResult[] = [];

// Initialize database seed data
cloudConnections.push({
  id: "conn-1",
  provider: "aws",
  name: "AWS-Production-Cluster",
  credentials: { roleArn: "arn:aws:iam::123456789012:role/SecurityScannerReader" },
  connectedAt: "2026-05-25T10:00:00Z"
});

scanHistories.push(
  {
    id: "scan-1",
    cloudName: "AWS-Production-Cluster",
    provider: "aws",
    timestamp: "2026-05-25T10:15:00Z",
    score: 62,
    tallies: { critical: 1, high: 2, medium: 3, low: 2 },
    findings: [
      {
        id: "aws-finding-1",
        provider: "aws",
        category: "storage",
        title: "S3 Bucket Publicly Readable",
        description: "AWS S3 bucket 'company-logs-archive' contains a policy configuration or ACL enabling public read access (AllUsers permission enabled).",
        resource: "company-logs-archive (S3 Bucket)",
        risk: "critical",
        checkedValue: "Public Access Enabled",
        expectedValue: "Public Access Blocked"
      },
      {
        id: "aws-finding-2",
        provider: "aws",
        category: "iam",
        title: "Root Account MFA Disabled",
        description: "The root billing account of the AWS environment does not have Multi-Factor Authentication (MFA) enabled.",
        resource: "AWS Root Account",
        risk: "high",
        checkedValue: "MFA Active: False",
        expectedValue: "MFA Active: True"
      },
      {
        id: "aws-finding-3",
        provider: "aws",
        category: "network",
        title: "Exposed SSH Port to World (0.0.0.0/0)",
        description: "Security Group 'sg-web-servers' allows TCP Port 22 connections from any external source CIDR block.",
        resource: "sg-web-servers (Security Group ID: sg-0897f1)",
        risk: "high",
        checkedValue: "Port 22 source: 0.0.0.0/0",
        expectedValue: "Port 22 source restricted"
      },
      {
        id: "aws-finding-4",
        provider: "aws",
        category: "encryption",
        title: "Unencrypted EBS Volumes Detected",
        description: "AWS EBS Elastic Block Storage volume does not use AWS-managed KMS or customer-managed CMKs for encryption-at-rest confirmation.",
        resource: "vol-0fc82d73b (EBS Volume)",
        risk: "medium",
        checkedValue: "Encrypted: False",
        expectedValue: "Encrypted: True"
      }
    ]
  },
  {
    id: "scan-2",
    cloudName: "AWS-Production-Cluster",
    provider: "aws",
    timestamp: "2026-05-26T14:30:00Z",
    score: 84,
    tallies: { critical: 0, high: 1, medium: 2, low: 3 },
    findings: [
      {
        id: "aws-finding-5",
        provider: "aws",
        category: "iam",
        title: "IAM User Over-Privileged Wildcard Policy",
        description: "IAM group 'AdminBackupGroup' contains an active inline statement policy allowing '*' administrative resources actions.",
        resource: "arn:aws:iam::123456789012:group/AdminBackupGroup",
        risk: "high",
        checkedValue: "Resource: * Actions: *",
        expectedValue: "Least privileges applied"
      },
      {
        id: "aws-finding-6",
        provider: "aws",
        category: "logging",
        title: "CloudTrail Trail Log File Validation Disabled",
        description: "Log file integrity validation is not configured, allowing logs to potentially be modified without tamper alerts.",
        resource: "arn:aws:cloudtrail:us-east-1:123456789012:trail/GlobalAudit",
        risk: "medium",
        checkedValue: "LogValidationValue: False",
        expectedValue: "LogValidationValue: True"
      }
    ]
  }
);

// ---------------- API ENDPOINTS -----------------

// Authentication API
app.post("/api/auth/register", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }
  if (mockUsers.has(username)) {
    return res.status(400).json({ error: "User already exists" });
  }
  mockUsers.set(username, password); // simplified secure storage placeholder
  res.json({ success: true, token: `jwt-token-for-${username}` });
});

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  const storedPassword = mockUsers.get(username);
  if (storedPassword && storedPassword === password) {
    res.json({ success: true, token: `jwt-token-for-${username}` });
  } else if (username === "admin" && password === "admin") {
    // default demo user credentials
    res.json({ success: true, token: "jwt-token-for-admin" });
  } else {
    res.status(401).json({ error: "Invalid credentials. Use admin/admin for demo preview!" });
  }
});

// Cloud Accounts API
app.get("/api/clouds/connections", (req, res) => {
  res.json(cloudConnections);
});

app.post("/api/clouds/connect", (req, res) => {
  const { provider, name, credentials } = req.body;
  if (!provider || !name) {
    return res.status(400).json({ error: "Provider and Name are required parameters." });
  }
  const newConn: CloudConnection = {
    id: `conn-${Date.now()}`,
    provider,
    name,
    credentials: credentials || {},
    connectedAt: new Date().toISOString()
  };
  cloudConnections.push(newConn);
  res.json({ success: true, connection: newConn });
});

app.delete("/api/clouds/disconnect/:id", (req, res) => {
  const { id } = req.params;
  const idx = cloudConnections.findIndex(c => c.id === id);
  if (idx > -1) {
    cloudConnections.splice(idx, 1);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Cloud connection ID not found." });
  }
});

// History Tracking API
app.get("/api/scanner/history", (req, res) => {
  res.json(scanHistories);
});

// Run Security Compliance Scanners
app.post("/api/scanner/run", (req, res) => {
  const { connectionId } = req.body;
  const connection = cloudConnections.find(c => c.id === connectionId);
  if (!connection) {
    return res.status(400).json({ error: "Active cloud connection profile must be selected." });
  }

  // Generate compliance and scan findings dynamically based on selected multi-cloud provider
  let score = 75;
  const findings: Finding[] = [];

  if (connection.provider === "aws") {
    score = Math.floor(65 + Math.random() * 20);
    findings.push(
      {
        id: `aws-f-${Date.now()}-1`,
        category: "iam",
        title: "IAM User Lacks Multi-Factor Authentication",
        description: "IAM user 'finance-automation' does not have active physical or virtual MFA tokens registered.",
        resource: "arn:aws:iam::123456789012:user/finance-automation",
        risk: score < 75 ? "critical" : "high",
        checkedValue: "MFA Enabled: False",
        expectedValue: "MFA Enabled: True"
      },
      {
        id: `aws-f-${Date.now()}-2`,
        category: "storage",
        title: "S3 Bucket Block Public Access Disabled",
        description: "The global bucket setting 'BlockPublicAccess' is disabled for storage vault 'customer-invoices'.",
        resource: "arn:aws:s3:::customer-invoices",
        risk: "high",
        checkedValue: "IgnorePublicAcls: False",
        expectedValue: "IgnorePublicAcls: True"
      },
      {
        id: `aws-f-${Date.now()}-3`,
        category: "network",
        title: "Default Security Group Allows Unrestricted Inbound Traffic",
        description: "The default Virtual Private Cloud (VPC) Security Group allows automatic open loop traffic from external sources.",
        resource: "sg-09df8c813a (Default SG)",
        risk: "medium",
        checkedValue: "Inbound Protocol: ALL, Source: 0.0.0.0/0",
        expectedValue: "No open inbound rules on default Security Group"
      },
      {
        id: `aws-f-${Date.now()}-4`,
        category: "logging",
        title: "VPC Flow Logs Disabled on Production Vault VPC",
        description: "VPC flow logs are not enabled, creating blindspots for ingress and egress traffic monitoring.",
        resource: "vpc-03b71cba23 (Prod-VPC)",
        risk: "low",
        checkedValue: "FlowLogsActive: False",
        expectedValue: "FlowLogsActive: True"
      }
    );
  } else if (connection.provider === "gcp") {
    score = Math.floor(70 + Math.random() * 15);
    findings.push(
      {
        id: `gcp-f-${Date.now()}-1`,
        category: "storage",
        title: "GCS Storage Bucket Publicly Readable",
        description: "Google Cloud Storage bucket 'assets_portal' permits individual object read rights to allUsers identity.",
        resource: "gcs://assets_portal",
        risk: "critical",
        checkedValue: "Entity: allUsers, Role: Reader",
        expectedValue: "Access restricted to authenticated domain/IAM"
      },
      {
        id: `gcp-f-${Date.now()}-2`,
        category: "network",
        title: "Default Firewall Rule Allows SSH Port 22 Ingress",
        description: "GCP VPC network contains firewall policy rule enabling port 22 connections globally.",
        resource: "gcp-firewall-ssh-all",
        risk: "high",
        checkedValue: "allowed: [tcp:22], sourceRanges: [0.0.0.0/0]",
        expectedValue: "sourceRanges constrained to bastion host CIDR"
      },
      {
        id: `gcp-f-${Date.now()}-3`,
        category: "iam",
        title: "Service Account Key Lacks Expiration Verification",
        description: "Legacy GCP User-managed Service Account key lacks safety expiration guidelines.",
        resource: "sa-backup-helper@gcp-prod.iam.gserviceaccount.com",
        risk: "medium",
        checkedValue: "Key Age: 420 Days",
        expectedValue: "Rotate keys every 90 days"
      },
      {
        id: `gcp-f-${Date.now()}-4`,
        category: "logging",
        title: "Cloud DNS Query Logging Status Disabled",
        description: "DNS resolution inquiries are not being audited, preventing forensic review of lookup attempts.",
        resource: "dns-zone-main (GCP DNS Zone)",
        risk: "low",
        checkedValue: "dnsLogging: Disabled",
        expectedValue: "dnsLogging: Enabled"
      }
    );
  } else {
    // Azure Scan Profiles
    score = Math.floor(72 + Math.random() * 18);
    findings.push(
      {
        id: `azure-f-${Date.now()}-1`,
        category: "network",
        title: "Network Security Group Open RDP Port 3389",
        description: "NSG allows inbound traffic on remote desktop administration port from unrestricted sources.",
        resource: "nsg-azure-web-prod (NSG)",
        risk: "critical",
        checkedValue: "Port: 3389, Access: Allow, Source: *",
        expectedValue: "Restrict port 3389 access to Virtual WAN or VPN"
      },
      {
        id: `azure-f-${Date.now()}-2`,
        category: "storage",
        title: "Azure Storage Secure Transfer Requirement Disabled",
        description: "Storage account permits legacy unencrypted plain-text HTTP protocol data connection.",
        resource: "azurestorprod01 (Storage Account)",
        risk: "high",
        checkedValue: "supportsHttpsTrafficOnly: False",
        expectedValue: "supportsHttpsTrafficOnly: True"
      },
      {
        id: `azure-f-${Date.now()}-3`,
        category: "iam",
        title: "Global Administrator Lacks MFA Verification",
        description: "An active Entra ID user directory login holding Global Admin permissions lacks active MFA.",
        resource: "sec-admin-group@myenterprise.azure.com",
        risk: "high",
        checkedValue: "ConditionalAccessState: Disabled",
        expectedValue: "MFA actively enforced by Conditional Access policy"
      },
      {
        id: `azure-f-${Date.now()}-4`,
        category: "logging",
        title: "Activity Log Diagnostic Diagnostic Settings Log Disabled",
        description: "Log settings fail to automatically push operational alerts to centralized Log Analytics Workspace.",
        resource: "/subscriptions/sub-id-019a/providers/microsoft.insights/diagnosticSettings",
        risk: "medium",
        checkedValue: "ActivityLogsStream: False",
        expectedValue: "ActivityLogsStream: True"
      }
    );
  }

  const critical = findings.filter(f => f.risk === "critical").length;
  const high = findings.filter(f => f.risk === "high").length;
  const medium = findings.filter(f => f.risk === "medium").length;
  const low = findings.filter(f => f.risk === "low").length;

  const results: ScanResult = {
    id: `scan-${Date.now()}`,
    cloudName: connection.name,
    provider: connection.provider,
    timestamp: new Date().toISOString(),
    score,
    tallies: { critical, high, medium, low },
    findings: findings.map(f => ({ ...f, provider: connection.provider }))
  };

  scanHistories.push(results);
  res.json({ success: true, results });
});

// Gemini-powered AI Risk Explanation and Remediation Commands Generator
app.post("/api/scanner/remediate", async (req, res) => {
  const { finding } = req.body;
  if (!finding) {
    return res.status(400).json({ error: "Missing finding information to remediate." });
  }

  const prompt = `You are a world-class certified Cloud Security Engineer (CISSP, CCSP). Explain the security risk, organizational impact, and provide clear CLI remediation actions for the following vulnerability finding:
  - Provider: ${finding.provider.toUpperCase()}
  - Title: ${finding.title}
  - Category: ${finding.category}
  - Description: ${finding.description}
  - Impacted Resource: ${finding.resource}
  - Logged State: ${finding.checkedValue} -> Expected State: ${finding.expectedValue}
  - Risk Level: ${finding.risk.toUpperCase()}

  Construct your response in a well-structured JSON format inside a Markdown-compatible JSON envelope. Do not include extra text.
  Expected JSON Properties:
  - explanation: A detailed 2-3 sentence overview of why this issue represents a security threat.
  - impact: What happens if an adversary exploits this (e.g., identity theft, lateral movement, database exfiltration).
  - commands: A concrete shell script box (e.g. AWS CLI, gcloud CLI, Azure CLI) OR Terraform configuration to fix this issue immediately.
  - auditCommand: A CLI command to verify that the remediation succeeded.
  - severityScoreReduction: Estimated visual improvement score points.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const aiText = response.text || "{}";
    const cleanedText = aiText.trim();
    const resultObj = JSON.parse(cleanedText);
    res.json(resultObj);
  } catch (error: any) {
    console.error("Gemini Scan Error:", error);
    // Standard secure fallback remediation model when Gemini can't be reached or key configuration is blank
    const standardRemediations: Record<string, any> = {
      aws: {
        explanation: `This configuration error breaks core cloud security standard guidelines. Permitting unrestricted resources accesses opens the target directly to credential harvesting or state tampering.`,
        impact: `Compromise of primary audit rails, credential stealing, or database extraction by threat actors.`,
        commands: `# Secure resource with restrictive policies\naws s3api put-public-access-block --bucket "${finding.resource.split(' ')[0]}" --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"`,
        auditCommand: `aws s3api get-public-access-block --bucket "${finding.resource.split(' ')[0]}"`,
        severityScoreReduction: 22
      },
      gcp: {
        explanation: `Failing to constrain access ports exposes services directly to automated port scanning, brute force guessing, and targeted protocol exploits.`,
        impact: `Denial-of-Service (DoS), lateral entry inside target network clusters, and remote shell deployment.`,
        commands: `# Restrict Firewall rules to authorized subnets\ngcloud compute firewall-rules update "${finding.resource}" --source-ranges="10.240.0.0/16" --allow=tcp:22`,
        auditCommand: `gcloud compute firewall-rules describe "${finding.resource}" --format="json"`,
        severityScoreReduction: 18
      },
      azure: {
        explanation: `Exposing administration endpoints globally leaves high-risk resources open to remote scanning, session-hijacking, or persistent authorization attempts.`,
        impact: `Compromise of application microservice instances, remote code execution, or internal state poisoning.`,
        commands: `# Apply network security target binding constraints\naz network nsg rule update --resource-group "ProdAdminRG" --nsg-name "${finding.resource.split(' ')[0]}" --name "Port_3389" --access "Deny" --source-address-prefixes "*"`,
        auditCommand: `az network nsg rule show --resource-group "ProdAdminRG" --nsg-name "${finding.resource.split(' ')[0]}" --name "Port_3389"`,
        severityScoreReduction: 25
      }
    };

    const fallback = standardRemediations[finding.provider] || standardRemediations.aws;
    res.json(fallback);
  }
});

// Configure Vite middleware and SPA routing
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cloud Security Server booting on port ${PORT}...`);
  });
}

initServer();
