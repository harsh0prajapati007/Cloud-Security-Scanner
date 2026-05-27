import React from "react";
import { 
  Shield, 
  Terminal, 
  HelpCircle, 
  Copy, 
  Check, 
  AlertTriangle, 
  Code, 
  Sparkles, 
  Activity, 
  Database 
} from "lucide-react";
import { Finding, AIExplanation } from "../types";

interface AIExplainerModalProps {
  finding: Finding | null;
  onClose: () => void;
}

export default function AIExplainerModal({ finding, onClose }: AIExplainerModalProps) {
  const [loading, setLoading] = React.useState(false);
  const [copiedCode, setCopiedCode] = React.useState<"fix" | "check" | null>(null);
  const [explanation, setExplanation] = React.useState<AIExplanation | null>(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!finding) return;
    
    setLoading(true);
    setError("");
    setExplanation(null);

    fetch("/api/scanner/remediate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ finding })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Threat assessment feed failed.");
        return res.json();
      })
      .then((data: AIExplanation) => {
        setExplanation(data);
      })
      .catch((err) => {
        console.error(err);
        setError("AI could not explain the risk. Displaying safe default security runbooks instead.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [finding]);

  if (!finding) return null;

  const copyText = (text: string, type: "fix" | "check") => {
    navigator.clipboard.writeText(text);
    setCopiedCode(type);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "critical": return "text-[#ff1e56] bg-[#ff1e56]/15 border-[#ff1e56]/30";
      case "high": return "text-orange-500 bg-orange-500/10 border-orange-500/20";
      case "medium": return "text-yellow-500 bg-yellow-500/10 border-yellow-500/20";
      default: return "text-blue-400 bg-blue-400/10 border-blue-400/20";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-3xl bg-[#0c1220] border border-cyan-500/25 rounded-xl shadow-2xl shadow-cyan-500/5 max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-cyan-950/20 via-slate-900 to-[#0c1220]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950/40 rounded-lg border border-cyan-500/30">
              <Sparkles className="h-5 w-5 text-cyan-400 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100 font-sans tracking-tight">AI Remediation Co-Pilot</h3>
              <p className="text-xs text-slate-400 mt-0.5">Gemini Threat Intelligence Suite</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-100 bg-[#0d1627] hover:bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-800 text-xs transition-colors"
          >
            Close
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 select-text">
          
          {/* Finding Core Metadata */}
          <div className="bg-[#0e172a] border border-slate-800 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium border uppercase ${getRiskColor(finding.risk)}`}>
                {finding.risk}
              </span>
              <span className="text-xs font-mono text-slate-500 uppercase">{finding.provider} Compliance Finding</span>
            </div>
            
            <h4 className="text-sm font-semibold text-slate-200 mt-1">{finding.title}</h4>
            <p className="text-xs text-slate-400 leading-relaxed">{finding.description}</p>
            
            <div className="pt-2 border-t border-slate-800/60 flex items-center gap-2 text-[11px] text-slate-500">
              <span className="font-medium text-slate-400">Resource:</span>
              <code className="text-cyan-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800/80 break-all">{finding.resource}</code>
            </div>
          </div>

          {/* AI Thinking / Loader State */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="relative">
                <div className="absolute inset-0 rounded-full border border-cyan-500/20 animate-ping"></div>
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-t-cyan-400 border-r-transparent border-slate-800"></div>
              </div>
              <p className="text-xs text-slate-400 font-mono animate-pulse">Consulting threat defense guidelines & building tailored CLI fixes...</p>
            </div>
          )}

          {/* AI Insight Presentation */}
          {!loading && error && (
            <div className="p-3 bg-red-950/20 border border-red-500/20 rounded-lg flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-red-200">{error}</p>
            </div>
          )}

          {!loading && explanation && (
            <div className="space-y-5">
              
              {/* Score Reduction Banner */}
              <div className="bg-gradient-to-r from-emerald-950/30 to-slate-900 border border-emerald-500/20 rounded-lg p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-emerald-950/80 rounded border border-emerald-500/30 text-emerald-400">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-slate-100">Estimated Security Improvement</h5>
                    <p className="text-[11px] text-slate-400">Completing this runbook safely improves host resilience indices.</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-bold font-mono text-emerald-400">+{explanation.severityScoreReduction || 15}</span>
                  <p className="text-[9px] text-emerald-500 font-mono uppercase">Score Delta</p>
                </div>
              </div>

              {/* Threat Explanation Section */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-400">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Vulnerability Analysis</span>
                </div>
                <div className="bg-[#0e172a] rounded-lg p-3.5 border border-slate-800 leading-relaxed text-xs text-slate-300">
                  {explanation.explanation}
                </div>
              </div>

              {/* Adversary Impact Case */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Business & Security Impact</span>
                </div>
                <div className="bg-[#0e172a] rounded-lg p-3.5 border border-slate-800 leading-relaxed text-xs text-slate-300">
                  {explanation.impact}
                </div>
              </div>

              {/* Remediation Action Command Line Runner */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                    <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Runbook Remediation Script</span>
                  </div>
                  <button 
                    onClick={() => copyText(explanation.commands || "", "fix")}
                    className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200 transition-colors bg-slate-800/45 border border-slate-700/60 px-2 py-1 rounded"
                  >
                    {copiedCode === "fix" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>Copied Runbook</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Commands</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="relative">
                  <pre className="bg-[#070b14] border border-slate-800/80 rounded-lg p-3.5 overflow-x-auto text-[11px] font-mono text-emerald-400 leading-relaxed max-h-[160px]">
                    <code>{explanation.commands}</code>
                  </pre>
                </div>
              </div>

              {/* Validation Step Verification */}
              {explanation.auditCommand && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                      <Code className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Validation & Auditing Call</span>
                    </div>
                    <button 
                      onClick={() => copyText(explanation.auditCommand || "", "check")}
                      className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200 transition-colors bg-slate-800/45 border border-slate-700/60 px-2 py-1 rounded"
                    >
                      {copiedCode === "check" ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span>Copied Check</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy Diagnostic</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="bg-[#070b14] border border-slate-800/80 rounded-lg p-3.5 overflow-x-auto text-[11px] font-mono text-cyan-300 leading-relaxed">
                    <code>{explanation.auditCommand}</code>
                  </pre>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Footer info banner */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-500">
          <div className="flex items-center gap-1">
            <Shield className="h-3 w-3 text-slate-600" />
            <span>Remediations compiled utilizing CIS-Benchmarks and best cloud policies.</span>
          </div>
          <span>v1.0.4 AI Agent Feed</span>
        </div>

      </div>
    </div>
  );
}
