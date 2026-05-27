export interface CloudConnection {
  id: string;
  provider: "aws" | "gcp" | "azure";
  name: string;
  credentials: Record<string, string>;
  connectedAt: string;
}

export interface Finding {
  id: string;
  provider: "aws" | "gcp" | "azure";
  category: "iam" | "storage" | "network" | "logging" | "encryption";
  title: string;
  description: string;
  resource: string;
  risk: "critical" | "high" | "medium" | "low";
  checkedValue: string;
  expectedValue: string;
}

export interface ScanResult {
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

export interface AIExplanation {
  explanation: string;
  impact: string;
  commands: string;
  auditCommand: string;
  severityScoreReduction: number;
}
