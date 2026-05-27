import React from "react";
import { 
  Shield, 
  Key, 
  Cpu, 
  Terminal, 
  Lock, 
  Network, 
  Activity, 
  AlertOctagon, 
  Clock, 
  Plus, 
  Check, 
  X,
  FileText
} from "lucide-react";
import { CloudConnection } from "../types";

interface CloudSettingsFormProps {
  connections: CloudConnection[];
  onConnected: (newConn: CloudConnection) => void;
  onDisconnected: (id: string) => void;
}

export default function CloudSettingsForm({ connections, onConnected, onDisconnected }: CloudSettingsFormProps) {
  const [provider, setProvider] = React.useState<"aws" | "gcp" | "azure">("aws");
  const [name, setName] = React.useState("");
  
  // Custom secure credentials matching multi-cloud guidelines
  const [awsRole, setAwsRole] = React.useState("");
  const [gcpKey, setGcpKey] = React.useState("");
  const [azureSecret, setAzureSecret] = React.useState("");
  
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [isConnecting, setIsConnecting] = React.useState(false);
  const [errors, setErrors] = React.useState("");

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrors("Cloud Account Profile Target Name is required.");
      return;
    }

    setErrors("");
    setIsConnecting(true);

    const credentials: Record<string, string> = {};
    if (provider === "aws") credentials.roleArn = awsRole || "arn:aws:iam::123456789012:role/SecurityScannerReader";
    if (provider === "gcp") credentials.privateKeyJson = gcpKey || '{"type": "service_account", "project_id": "gcp-production-security"}';
    if (provider === "azure") credentials.clientSecret = azureSecret || "az_sec_90adfj01a7dfaq";

    fetch("/api/clouds/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, name, credentials })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Connection request failed.");
        return res.json();
      })
      .then((data) => {
        if (data.success && data.connection) {
          onConnected(data.connection);
          setName("");
          setAwsRole("");
          setGcpKey("");
          setAzureSecret("");
        }
      })
      .catch((err) => {
        setErrors("Failed to save secure cloud accounts details. Confirm backend server connectivity.");
      })
      .finally(() => {
        setIsConnecting(false);
      });
  };

  const verifyDelete = (id: string) => {
    fetch(`/api/clouds/disconnect/${id}`, { method: "DELETE" })
      .then((res) => {
        if (!res.ok) throw new Error("Disconnect request failed");
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          onDisconnected(id);
        }
      })
      .catch((err) => {
        console.error(err);
      });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      
      {/* Settings inputs */}
      <div className="lg:col-span-5 bg-[#0e172a] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
        <form onSubmit={handleConnect} className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Lock className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-100 font-sans tracking-tight">Connect Secure Cloud Environment</h3>
          </div>
          
          {errors && (
            <p className="text-xs text-red-400 bg-red-950/20 border border-red-500/20 p-2.5 rounded">{errors}</p>
          )}

          {/* Provider Selection */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Select Provider</label>
            <div className="grid grid-cols-3 gap-2">
              {(["aws", "gcp", "azure"] as const).map((prov) => (
                <button
                  type="button"
                  key={prov}
                  onClick={() => setProvider(prov)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all flex flex-col items-center justify-center gap-1.5 ${
                    provider === prov 
                      ? "bg-cyan-950/20 border-cyan-400/40 text-cyan-400" 
                      : "bg-[#0c1220] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <span className="uppercase font-mono text-[10px]">{prov}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Configuration Parameters */}
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Account Profile Connection Name</label>
              <input
                type="text"
                placeholder="e.g. Production Cluster VPC"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#070b14] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/40 transition-colors"
                required
              />
            </div>

            {provider === "aws" && (
              <div className="space-y-1.5 animate-fadeIn">
                <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Cross-Account Assume Role ARN Prefix</label>
                <input
                  type="text"
                  placeholder="arn:aws:iam::123456789012:role/SecurityScannerReader"
                  value={awsRole}
                  onChange={(e) => setAwsRole(e.target.value)}
                  className="w-full bg-[#070b14] border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-300 focus:outline-none focus:border-cyan-500/40 transition-colors"
                />
                <p className="text-[9px] text-slate-500">Creates read-only secure workspace session using sts:AssumeRole IAM permissions.</p>
              </div>
            )}

            {provider === "gcp" && (
              <div className="space-y-1.5 animate-fadeIn">
                <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Service Account Private Key JSON</label>
                <textarea
                  placeholder='{"type": "service_account", "project_id": "gcp-prod-compliance"}'
                  value={gcpKey}
                  onChange={(e) => setGcpKey(e.target.value)}
                  className="w-full h-20 bg-[#070b14] border border-slate-800 rounded-lg p-2.5 text-xs font-mono text-slate-300 focus:outline-none focus:border-cyan-500/40 transition-colors resize-none"
                />
                <p className="text-[9px] text-slate-500">Stored safely using full symmetric encrypting block processes.</p>
              </div>
            )}

            {provider === "azure" && (
              <div className="space-y-1.5 animate-fadeIn">
                <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Azure Tenant / Active Secret Certificate</label>
                <input
                  type="password"
                  placeholder="••••••••••••••••••••••••••••••••"
                  value={azureSecret}
                  onChange={(e) => setAzureSecret(e.target.value)}
                  className="w-full bg-[#070b14] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/40 transition-colors"
                />
                <p className="text-[9px] text-slate-500">Requires App Registration holding Directory Readers API permissions.</p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isConnecting}
            className="w-full bg-cyan-500 hover:bg-cyan-400 text-[#0c1220] py-2 px-4 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 mt-2 disabled:bg-slate-800 disabled:text-slate-500"
          >
            {isConnecting ? (
              <span className="animate-pulse">Locking credentials...</span>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Save Secure Connection</span>
              </>
            )}
          </button>
        </form>

        <div className="pt-4 mt-4 border-t border-slate-800/60 text-[10px] text-slate-500 flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-slate-600" />
          <span>All secrets and IAM policies are processed in strict sandboxed secure isolation.</span>
        </div>
      </div>

      {/* Connection instances list */}
      <div className="lg:col-span-7 bg-[#0e172a] border border-slate-800 rounded-xl p-6 space-y-4 flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-100 font-sans tracking-tight">Active Connected Accounts</h3>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 px-2 py-0.5 rounded bg-emerald-950/30 border border-emerald-500/20 uppercase font-semibold">
            {connections.length} Environments Connected
          </span>
        </div>

        {connections.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 border border-dashed border-slate-800 rounded-lg text-center p-6 bg-slate-950/20">
            <AlertOctagon className="h-8 w-8 text-slate-600 mb-2.5" />
            <p className="text-xs font-semibold text-slate-400">No active cloud accounts configured</p>
            <p className="text-[10px] text-slate-500 mt-1 max-w-xs leading-normal">Configure assumed read-only role settings on the left panel to scan infrastructure security postures.</p>
          </div>
        ) : (
          <div className="space-y-2.5 overflow-y-auto max-h-[350px] flex-1 pr-1">
            {connections.map((conn) => (
              <div 
                key={conn.id} 
                className="bg-[#0c1220] border border-slate-800 hover:border-slate-700/80 rounded-lg p-3.5 flex items-center justify-between transition-colors gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-2 rounded border font-mono text-[10px] font-bold tracking-wider uppercase shrink-0 ${
                    conn.provider === "aws" 
                      ? "bg-orange-500/10 border-orange-500/25 text-orange-500" 
                      : conn.provider === "gcp" 
                      ? "bg-blue-500/10 border-blue-500/25 text-blue-400" 
                      : "bg-cyan-500/10 border-cyan-500/25 text-cyan-400"
                  }`}>
                    {conn.provider}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-200 truncate">{conn.name}</h4>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5 max-w-xs truncate flex items-center gap-1">
                      <Clock className="h-3 w-3 inline shrink-0" />
                      Saved: {new Date(conn.connectedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => verifyDelete(conn.id)}
                    className="text-[10px] font-semibold text-rose-400 hover:text-rose-300 bg-rose-950/20 hover:bg-rose-950/40 border border-rose-500/15 py-1.5 px-3 rounded-md transition-colors shrink-0 cursor-pointer"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
