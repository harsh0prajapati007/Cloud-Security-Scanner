import React from "react";
import { 
  ShieldAlert, 
  ShieldCheck, 
  ShieldAlert as AlertIcon, 
  Server, 
  Database, 
  Key, 
  Settings, 
  Cpu, 
  Terminal, 
  BarChart2, 
  LogOut, 
  Sparkles, 
  Play, 
  RefreshCw, 
  Download, 
  FileText, 
  Search, 
  User, 
  TerminalSquare, 
  FileCheck,
  CheckCircle,
  Clock,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CloudConnection, Finding, ScanResult } from "./types";
import CloudSettingsForm from "./components/CloudSettingsForm";
import AIExplainerModal from "./components/AIExplainerModal";
import { exportScanToCSV, generateLocalReportPDF } from "./utils";

export default function App() {
  const [activeTab, setActiveTab] = React.useState<"dashboard" | "accounts" | "docs">("dashboard");
  const [connections, setConnections] = React.useState<CloudConnection[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = React.useState<string>("");
  const [scanHistory, setScanHistory] = React.useState<ScanResult[]>([]);
  const [latestScan, setLatestScan] = React.useState<ScanResult | null>(null);
  
  // Terminal Logs Console feed
  const [consoleLogs, setConsoleLogs] = React.useState<string[]>([
    "SEC_CORE: Security scanner initialized successfully.",
    "SEC_CORE: Connected securely to localized database schemas.",
    "SYS_ALERT: Ready for secure cloud compliance scanning."
  ]);
  const [isScanning, setIsScanning] = React.useState(false);
  const [selectedFinding, setSelectedFinding] = React.useState<Finding | null>(null);
  
  // Client Authentication Simulator
  const [token, setToken] = React.useState<string | null>(() => localStorage.getItem("cloudsec_jwt_token"));
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [authError, setAuthError] = React.useState("");
  const [isRegistering, setIsRegistering] = React.useState(false);

  // Load cloud connections and historical scan logs on boot
  React.useEffect(() => {
    // Check local credential caches
    fetch("/api/clouds/connections")
      .then((res) => res.json())
      .then((data: CloudConnection[]) => {
        setConnections(data);
        if (data.length > 0) setSelectedConnectionId(data[0].id);
      })
      .catch((err) => console.error("Cloud Connection Load Error:", err));

    fetch("/api/scanner/history")
      .then((res) => res.json())
      .then((data: ScanResult[]) => {
        setScanHistory(data);
        if (data.length > 0) {
          // Sort to find latest
          const sorted = [...data].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          setLatestScan(sorted[0]);
        }
      })
      .catch((err) => console.error("Scan History Load Error:", err));
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    
    fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username || "admin", password: password || "admin" })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Incorrect user authentication credentials.");
        return res.json();
      })
      .then((data) => {
        if (data.success && data.token) {
          localStorage.setItem("cloudsec_jwt_token", data.token);
          setToken(data.token);
          setConsoleLogs(prev => [...prev, `AUTH_SYSTEM: User authenticated successfully.`]);
        }
      })
      .catch((err) => {
        setAuthError("Authentication failure. Hint: Use admin / admin.");
      });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    
    fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Registration failed or user already exists.");
        return res.json();
      })
      .then((data) => {
        if (data.success && data.token) {
          localStorage.setItem("cloudsec_jwt_token", data.token);
          setToken(data.token);
          setConsoleLogs(prev => [...prev, `AUTH_SYSTEM: New cloud safety profile created for ${username}.`]);
        }
      })
      .catch((err) => {
        setAuthError("Registration failed. Try configuring another unique username.");
      });
  };

  const handleLogout = () => {
    localStorage.removeItem("cloudsec_jwt_token");
    setToken(null);
    setConsoleLogs(prev => [...prev, "AUTH_SYSTEM: Session token destroyed successfully."]);
  };

  // Run dynamic target validation audit scans
  const runActiveScan = () => {
    if (!selectedConnectionId) {
      setConsoleLogs(prev => [...prev, "ERROR: No cloud connection profiles selected."]);
      return;
    }
    
    const targetConn = connections.find(c => c.id === selectedConnectionId);
    if (!targetConn) return;

    setIsScanning(true);
    setConsoleLogs(prev => [
      ...prev,
      `SCAN_INIT: Launching multi-cloud compliance scans on target: ${targetConn.name}`,
      "SCAN_EXEC: Loading CIS AWS/GCP/Azure posture verification matrices...",
      "SCAN_EXEC: Querying API endpoints for IAM credential checks...",
      "SCAN_EXEC: Evaluating S3/Cloud Storage object policies and bucket permissions...",
      "SCAN_EXEC: Verifying security firewalls and default VPC source blocks..."
    ]);

    fetch("/api/scanner/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ connectionId: selectedConnectionId })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Scan request failed");
        return res.json();
      })
      .then((data) => {
        if (data.success && data.results) {
          setLatestScan(data.results);
          setScanHistory(prev => [data.results, ...prev]);
          setConsoleLogs(prev => [
            ...prev,
            "SCAN_COMPLETE: Audit scans completed.",
            `SCAN_SUMMARY: Security Score computed: ${data.results.score}/100. Discovered: ${data.results.tallies.critical} Critical issues.`
          ]);
        }
      })
      .catch((err) => {
        setConsoleLogs(prev => [...prev, "ERROR: Compliance posture scan failed. Connect a valid endpoint."]);
      })
      .finally(() => {
        setIsScanning(false);
      });
  };

  const handleConnected = (newConn: CloudConnection) => {
    setConnections(prev => [...prev, newConn]);
    setSelectedConnectionId(newConn.id);
    setConsoleLogs(prev => [...prev, `CLOUD_SET: New cloud profile added: [${newConn.provider.toUpperCase()}] ${newConn.name}`]);
  };

  const handleDisconnected = (id: string) => {
    setConnections(prev => prev.filter(c => c.id !== id));
    if (selectedConnectionId === id) setSelectedConnectionId("");
    setConsoleLogs(prev => [...prev, `CLOUD_SET: Connection target ID ${id} unlinked successfully.`]);
  };

  const getRiskBadgeColor = (risk: string) => {
    switch (risk) {
      case "critical": return "text-[#ff1e56] bg-[#ff1e56]/15 border-[#ff1e56]/25";
      case "high": return "text-orange-500 bg-orange-500/10 border-orange-500/15";
      case "medium": return "text-yellow-500 bg-yellow-500/10 border-yellow-500/15";
      default: return "text-blue-400 bg-blue-400/10 border-blue-400/15";
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case "iam": return <User className="h-4 w-4 shrink-0" />;
      case "storage": return <Database className="h-4 w-4 shrink-0" />;
      case "network": return <Server className="h-4 w-4 shrink-0" />;
      case "logging": return <Clock className="h-4 w-4 shrink-0" />;
      default: return <Key className="h-4 w-4 shrink-0" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-300 font-sans flex flex-col antialiased">
      
      {/* 1. Login Authentication Overlay If Not Authenticated */}
      {!token ? (
        <div className="flex-1 flex items-center justify-center p-4 bg-radial from-[#0c1220] to-[#070b14]">
          <div className="w-full max-w-md bg-[#0e172a] border border-cyan-500/20 rounded-2xl shadow-2xl p-8 space-y-6">
            
            <div className="text-center space-y-2">
              <div className="mx-auto h-12 w-12 rounded-xl bg-cyan-950/40 border border-cyan-400/40 flex items-center justify-center shadow-lg shadow-cyan-500/10">
                <ShieldAlert className="h-6 w-6 text-cyan-400 animate-pulse" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-100">CLOUD INTELLIGENCE PLATFORM</h1>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-normal">Interactive Full-Stack Posture & Misconfiguration compliance Inspector</p>
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-red-950/25 border border-red-500/20 text-xs text-red-200">
                {authError}
              </div>
            )}

            <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-semibold letter-wider text-slate-500">Username Reference</label>
                <input
                  type="text"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#070b14] border border-slate-800 rounded-lg px-4 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/40 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-semibold letter-wider text-slate-500">Security Access Key/Password</label>
                <input
                  type="password"
                  placeholder="admin (for demo preview)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#070b14] border border-slate-800 rounded-lg px-4 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/40 transition-colors"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-[#0c1220] font-semibold text-xs py-3 rounded-lg cursor-pointer transition-colors shadow-lg shadow-cyan-500/15"
              >
                {isRegistering ? "Create System Account" : "Access Security Dashboard"}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-[10px]">
              <button 
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setAuthError("");
                }}
                className="text-cyan-400 hover:underline cursor-pointer"
              >
                {isRegistering ? "Already registered? Login here" : "Need to register? Sign up here"}
              </button>
              <span className="text-slate-500">Port 3000 Secured Tunnel</span>
            </div>

          </div>
        </div>
      ) : (
        /* 2. Main Authenticated Interface Dashboard Area */
        <>
          {/* Header */}
          <header className="border-b border-slate-800/80 bg-[#0c1220]/90 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
              
              {/* Brand Logo Identity */}
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-cyan-950/50 border border-cyan-500/30 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-cyan-400" />
                </div>
                <div>
                  <h1 className="text-sm font-bold tracking-tight text-slate-100 font-sans flex items-center gap-1.5">
                    CLOUDSEC <span className="text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-1.5 py-0.5 rounded text-[10px] font-mono tracking-wider ml-1">CO-PILOT</span>
                  </h1>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">Automated Compliance Threat Modeling & Audit Suite</p>
                </div>
              </div>

              {/* Central Operations Navigation Panel */}
              <nav className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                    activeTab === "dashboard"
                      ? "bg-slate-800/90 border-slate-700 text-slate-100"
                      : "bg-[#090d18] border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Scanner Dashboard
                </button>
                <button
                  onClick={() => setActiveTab("accounts")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                    activeTab === "accounts"
                      ? "bg-slate-800/90 border-slate-700 text-slate-100"
                      : "bg-[#090d18] border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Cloud Settings
                </button>
                <button
                  onClick={() => setActiveTab("docs")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                    activeTab === "docs"
                      ? "bg-slate-800/90 border-slate-700 text-slate-100"
                      : "bg-[#090d18] border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  System Manuals
                </button>
              </nav>

              {/* User Profiling controls */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs">
                  <User className="h-3.5 w-3.5 text-slate-500" />
                  <span className="text-slate-300 font-mono">admin_root</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer transition-colors"
                  title="Logout Session"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

            </div>
          </header>

          {/* Core Layout Main Frame */}
          <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">

            {/* Dashboard View Panel */}
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                
                {/* Visual Scoring Gauge and Stats Bento */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                  
                  {/* Gauge score visual */}
                  <div className="md:col-span-4 bg-[#0e172a] border border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center text-center">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Security Compliance Rating</h3>
                    
                    <div className="relative flex items-center justify-center p-2 mb-4">
                      {/* Circular Progress Gauge */}
                      <svg className="w-36 h-36 transform -rotate-90">
                        <circle
                          cx="72"
                          cy="72"
                          r="62"
                          className="stroke-slate-800/50"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <motion.circle
                          cx="72"
                          cy="72"
                          r="62"
                          className={`stroke-cyan-500`}
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 62}
                          initial={{ strokeDashoffset: 2 * Math.PI * 62 }}
                          animate={{ 
                            strokeDashoffset: 2 * Math.PI * 62 * (1 - (latestScan?.score || 100) / 100),
                            stroke: (latestScan?.score || 100) > 75 ? "#10b981" : (latestScan?.score || 100) > 50 ? "#f59e0b" : "#ff1e56"
                          }}
                          transition={{ duration: 1.2, ease: "easeOut" }}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold font-mono text-slate-100">{latestScan ? latestScan.score : "--"}</span>
                        <span className="text-[9px] uppercase tracking-widest text-slate-500 font-semibold mt-0.5">Score</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed max-w-xs">
                      {latestScan 
                        ? `Evaluation completed against CIS benchmark specifications for ${latestScan.cloudName}.`
                        : "Connect a cloud target profile and launch posture inspection scans to compute score."}
                    </p>
                  </div>

                  {/* Operational Threats Tallies Bento */}
                  <div className="md:col-span-8 bg-[#0e172a] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                        <div>
                          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Discovered Risk Matrix</h3>
                          <p className="text-[10px] text-slate-500">Categorized according to severity impact indices.</p>
                        </div>
                        {latestScan && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => generateLocalReportPDF(latestScan, connections)}
                              className="flex items-center gap-1 text-[10px] font-semibold text-cyan-400 bg-cyan-950/30 border border-cyan-400/20 py-1.5 px-3 rounded-lg hover:bg-cyan-950/50 transition-colors cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>Print/Save Audit Report</span>
                            </button>
                            <button
                              onClick={() => exportScanToCSV(latestScan)}
                              className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-[#090d18] border border-slate-800 py-1.5 px-3 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Export CSV</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Score Metrics Grid indicators */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                        <div className="bg-[#070b14] border border-slate-800/80 p-4 rounded-xl text-center">
                          <span className="text-xl font-mono font-bold text-[#ff1e56]">{latestScan ? latestScan.tallies.critical : 0}</span>
                          <span className="block text-[9px] uppercase text-slate-500 tracking-wider font-semibold mt-1">Critical Risks</span>
                        </div>
                        <div className="bg-[#070b14] border border-slate-800/80 p-4 rounded-xl text-center">
                          <span className="text-xl font-mono font-bold text-orange-400">{latestScan ? latestScan.tallies.high : 0}</span>
                          <span className="block text-[9px] uppercase text-slate-500 tracking-wider font-semibold mt-1">High Risks</span>
                        </div>
                        <div className="bg-[#070b14] border border-slate-800/80 p-4 rounded-xl text-center">
                          <span className="text-xl font-mono font-bold text-yellow-400">{latestScan ? latestScan.tallies.medium : 0}</span>
                          <span className="block text-[9px] uppercase text-slate-500 tracking-wider font-semibold mt-1">Medium Risks</span>
                        </div>
                        <div className="bg-[#070b14] border border-slate-800/80 p-4 rounded-xl text-center">
                          <span className="text-xl font-mono font-bold text-blue-400">{latestScan ? latestScan.tallies.low : 0}</span>
                          <span className="block text-[9px] uppercase text-slate-500 tracking-wider font-semibold mt-1">Low Risks</span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-800/60 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                        <span>Latest Compliance Feed Target Asset: <strong className="text-slate-300 font-sans">{latestScan ? latestScan.cloudName : "None"}</strong></span>
                      </div>
                      <span className="font-mono text-[10px]">Audit timestamp: {latestScan ? new Date(latestScan.timestamp).toLocaleString() : "awaiting scan launch"}</span>
                    </div>

                  </div>
                </div>

                {/* Secure Target trigger control console & historical scanning grid visual */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  
                  {/* Scan Engine Execution Drawer */}
                  <div className="lg:col-span-5 bg-[#0e172a] border border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Cpu className="h-4 w-4 text-cyan-400" />
                          <h3 className="text-sm font-semibold text-slate-100 font-sans tracking-tight">Active Scan Controller</h3>
                        </div>
                        <Sparkles className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
                      </div>

                      {/* Select target profile account inline dropdown */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Select Active Target Workspace</label>
                        {connections.length === 0 ? (
                          <div className="p-3 bg-[#070b14] border border-slate-800 rounded-md text-xs text-slate-500 flex justify-between items-center text-[10px]">
                            <span>No Cloud Targets config files configured yet.</span>
                            <button 
                              onClick={() => setActiveTab("accounts")}
                              className="text-cyan-400 hover:underline cursor-pointer"
                            >
                              Create profile
                            </button>
                          </div>
                        ) : (
                          <select
                            value={selectedConnectionId}
                            onChange={(e) => setSelectedConnectionId(e.target.value)}
                            className="w-full bg-[#070b14] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/40 cursor-pointer"
                          >
                            {connections.map((c) => (
                              <option key={c.id} value={c.id}>
                                [{c.provider.toUpperCase()}] {c.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Launch scanning actions buttons */}
                      <div className="pt-2">
                        <button
                          onClick={runActiveScan}
                          disabled={isScanning || !selectedConnectionId}
                          className="w-full bg-emerald-500 hover:bg-emerald-400 text-[#0c1220] py-2.5 px-4 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5 disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          {isScanning ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span className="font-mono text-[10px] tracking-wider uppercase">Scanning Infrastructure...</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 shrink-0" />
                              <span className="font-mono text-[10px] tracking-wider uppercase">Execute Compliance Scan</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Historical Tracking timeline timeline */}
                    <div className="border-t border-slate-800/60 pt-4 space-y-2">
                      <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 font-mono">Historical Score Logging</h4>
                      {scanHistory.length === 0 ? (
                        <p className="text-[10px] text-slate-600">No telemetry log lines stored.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-[110px] overflow-y-auto pr-1">
                          {scanHistory.map((h, i) => (
                            <div key={h.id} className="flex items-center justify-between text-[11px] bg-[#070b14]/70 p-2 border border-slate-800/40 rounded">
                              <span className="font-mono text-[10px] text-slate-400">{new Date(h.timestamp).toLocaleDateString()} {new Date(h.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-slate-500 uppercase">[{h.provider}]</span>
                                <span className={`font-mono font-bold ${h.score > 75 ? "text-emerald-400" : h.score > 50 ? "text-yellow-400" : "text-[#ff1e56]"}`}>
                                  {h.score}/100
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Operational Terminal Log console */}
                  <div className="lg:col-span-7 bg-[#0c1220] border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between">
                    <div className="bg-slate-900/60 p-3 border-b border-slate-800/80 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <TerminalSquare className="h-4 w-4 text-slate-400" />
                        <span className="text-[11px] font-mono tracking-wide text-slate-400 font-semibold uppercase">Scanner Live Pipeline Log</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span className="text-[9px] font-mono font-semibold text-emerald-400 uppercase">Interactive Connection Tunnel Running</span>
                      </div>
                    </div>
                    
                    {/* Console feed output panel */}
                    <div className="p-4 bg-[#070b14] font-mono text-xs text-slate-400 h-60 overflow-y-auto space-y-1.5 leading-relaxed selection:bg-slate-800">
                      {consoleLogs.map((log, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <span className="text-slate-600 select-none">&gt;</span>
                          <span className={`${
                            log.includes("ERROR") 
                              ? "text-rose-500" 
                              : log.includes("SCAN_COMPLETE") 
                              ? "text-emerald-400 font-bold" 
                              : log.includes("SCAN_INIT")
                              ? "text-cyan-400 font-semibold"
                              : "text-slate-400"
                          }`}>{log}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-slate-900/40 border-t border-slate-800/85 flex justify-between items-center text-[10px] text-slate-500">
                      <span>Telemetry Channel Secured</span>
                      <button 
                        onClick={() => {
                          setConsoleLogs([
                            "SEC_CORE: Security scanner terminal lines cleared.",
                            "SYS_ALERT: Ready for secure cloud compliance scanning."
                          ]);
                        }} 
                        className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer font-semibold underline text-[9px] uppercase"
                      >
                        Clear terminal logs
                      </button>
                    </div>
                  </div>

                </div>

                {/* Core Findings Table drawer list */}
                <div className="bg-[#0e172a] border border-slate-800 rounded-xl overflow-hidden">
                  
                  <div className="p-5 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-[#0e172a] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Compliance Findings & Security Discrepancies</h3>
                      <p className="text-[10px] text-slate-500">Click on any warning to invoke the AI Co-Pilot for localized shell fix scripts.</p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1 rounded">
                        Audit Findings Discovered: {latestScan ? latestScan.findings.length : 0}
                      </span>
                    </div>
                  </div>

                  {!latestScan ? (
                    <div className="py-16 text-center text-slate-500 p-6 flex flex-col items-center justify-center">
                      <ShieldCheck className="h-10 w-10 text-slate-700 mb-3" />
                      <h4 className="text-xs font-bold text-slate-400">Scan Pipeline Empty</h4>
                      <p className="text-[10px] text-slate-500 mt-1 max-w-sm leading-normal">Configure cloud connection keys under Cloud Settings and click "Execute Compliance Scan" above to populate vulnerability reports.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
                        <thead>
                          <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono bg-[#0c1220]">
                            <th className="py-3 px-4 w-[12%]">Risk Rating</th>
                            <th className="py-3 px-4 w-[16%]">Category</th>
                            <th className="py-3 px-4 w-[32%]">Vulnerability Discovered</th>
                            <th className="py-3 px-4 w-[28%]">Impacted Resource</th>
                            <th className="py-3 px-4 w-[12%] text-right">Remedial</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                          {latestScan.findings.map((f) => (
                            <tr 
                              key={f.id} 
                              className="hover:bg-[#0c1220]/45 font-sans transition-colors group text-xs text-slate-300"
                            >
                              <td className="py-3.5 px-4 font-mono font-medium">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider font-mono uppercase inline-block border ${getRiskBadgeColor(f.risk)}`}>
                                  {f.risk}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2 text-slate-400">
                                  {getCategoryIcon(f.category)}
                                  <span className="uppercase text-[10px] font-mono tracking-wider font-bold">{f.category}</span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <div>
                                  <h4 className="font-bold text-slate-200">{f.title}</h4>
                                  <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed truncate max-w-sm" title={f.description}>{f.description}</p>
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <code className="text-slate-400 bg-slate-900/60 px-1.5 py-0.5 rounded text-[10px] font-mono border border-slate-850 truncate max-w-xs block select-all inline-block">
                                  {f.resource}
                                </code>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={() => setSelectedFinding(f)}
                                  className="text-[10px] font-semibold text-cyan-400 hover:text-cyan-300 bg-cyan-950/40 hover:bg-cyan-950/60 border border-cyan-400/20 py-1 px-2.5 rounded transition-colors cursor-pointer shrink-0"
                                >
                                  How to Fix
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="p-4 bg-slate-950/60 border-t border-slate-800 text-[10px] text-slate-500 flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 text-emerald-500 shrink-0" />
                    <span>Scans cover primary CIS configurations, including checking MFA status, logging trails, S3 wildcard privileges, and open ingress ports.</span>
                  </div>

                </div>

              </div>
            )}

            {/* Cloud account profile setups tab */}
            {activeTab === "accounts" && (
              <div>
                <CloudSettingsForm 
                  connections={connections}
                  onConnected={handleConnected}
                  onDisconnected={handleDisconnected}
                />
              </div>
            )}

            {/* Educational Documentation System manuals reference */}
            {activeTab === "docs" && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 select-text">
                
                {/* Lateral menus */}
                <div className="md:col-span-3 bg-[#0e172a] border border-slate-800 rounded-xl p-5 space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Portfolio Manuals</h4>
                  <ul className="space-y-1 text-xs">
                    <li><a href="#about" className="block py-1.5 px-2.5 rounded bg-slate-800/50 hover:bg-slate-800 text-slate-200 font-semibold">About the Project</a></li>
                    <li><a href="#fastapi-backend" className="block py-1.5 px-2.5 rounded hover:bg-slate-800/50 text-slate-400 hover:text-slate-200">Python Backend Architecture</a></li>
                    <li><a href="#docker-env" className="block py-1.5 px-2.5 rounded hover:bg-slate-800/50 text-slate-400 hover:text-slate-200">DevOps &amp; Docker Configs</a></li>
                    <li><a href="#test-suites" className="block py-1.5 px-2.5 rounded hover:bg-slate-800/50 text-slate-400 hover:text-slate-200">Testing &amp; Pytest Suites</a></li>
                  </ul>
                  <div className="pt-2">
                    <p className="text-[10px] text-slate-500 leading-normal">
                      Full repository files requested (backend/, docker/, tests/, etc.) have been generated inside your active workspace directories. Use settings downloads or exporter ZIP menus to inspect directly!
                    </p>
                  </div>
                </div>

                {/* Main explanations manual grid */}
                <div className="md:col-span-9 bg-[#0e172a] border border-slate-800 rounded-xl p-6 space-y-6 leading-relaxed text-xs text-slate-300 max-h-[600px] overflow-y-auto pr-2">
                  
                  <section id="about" className="space-y-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-cyan-400" />
                      <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Developer &amp; Security Engineering Portfolio</h3>
                    </div>
                    <p>
                      This interactive full-stack suite is designed as an enterprise security posture manager (CSPM) portfolio project, perfect for demonstrating a combination of full-stack design, DevOps competence, and cybersecurity awareness.
                    </p>
                    <p>
                      The current live preview leverages a high-fidelity scanning engine proxying into <strong>Gemini 3.5 Flash</strong> securely via server-side Express routes. This maintains secret integrity and fulfills modern cloud architectures.
                    </p>
                  </section>

                  <section id="fastapi-backend" className="space-y-3 pt-4 border-t border-slate-800/70">
                    <div className="flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-cyan-400 font-mono" />
                      <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Python FastAPI Backend Details</h3>
                    </div>
                    <p>
                      To satisfy the core technical framework requested, we have generated complete, modular Python FastAPI structures under <code>/backend</code> inside this workspace. This code uses:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-slate-400">
                      <li><strong>SQLAlchemy &amp; PostgreSQL</strong> models representing cloud connections, users list, and historic compliance audit scans.</li>
                      <li><strong>Celery &amp; Redis</strong> background task setups for non-blocking compliance scanning processes.</li>
                      <li><strong>JWT Authentication</strong> password hashes, verified keys, and bearer validation.</li>
                      <li>Modular endpoints mapped cleanly to allow deep integration.</li>
                    </ul>
                  </section>

                  <section id="docker-env" className="space-y-3 pt-4 border-t border-slate-800/70">
                    <div className="flex items-center gap-2">
                      <Server className="h-4 w-4 text-cyan-400" />
                      <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">DevOps &amp; Docker Support</h3>
                    </div>
                    <p>
                      The Docker configuration allows teams to execute multi-service container builds instantly. Under <code>/docker</code> inside the root directory, we have bundled:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-slate-400">
                      <li>A multi-stage, secure production <code>Dockerfile</code> for Python compile stages.</li>
                      <li>A <code>docker-compose.yml</code> file wiring FastAPI, CeleryWorkers, PostgreSQL records databases, and Redis caches onto a private secure isolated network bridging port <code>8000</code>.</li>
                      <li>Kubernetes deployment templates for deployment pipelines.</li>
                    </ul>
                  </section>

                  <section id="test-suites" className="space-y-3 pt-4 border-t border-slate-800/70">
                    <div className="flex items-center gap-2">
                      <FileCheck className="h-4 w-4 text-cyan-400" />
                      <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Validation &amp; Pytest Suites</h3>
                    </div>
                    <p>
                      Under <code>/tests</code>, find highly robust, parameterized python pytest units matching authentication checks, mock STS credentials calls, IAM asterisks compliance rules logic, and security score calculations. Refer to the system files or execute pytests inside custom local scopes.
                    </p>
                  </section>

                </div>

              </div>
            )}

          </main>

          {/* Footer informational panel */}
          <footer className="border-t border-slate-800/80 bg-[#070b14] py-6 px-6 text-center text-xs text-slate-500">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="font-mono text-[10px]">CloudSec compliance Inspector Suite • v1.0.4 Client Build</span>
              <div className="flex items-center gap-4 text-[10px]">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Interactive Preview Live</span>
                </span>
                <span>•</span>
                <span>Port 3000 Active</span>
              </div>
            </div>
          </footer>
        </>
      )}

      {/* 3. AI Copilot Explainer Modal Drawer Overlay */}
      <AnimatePresence>
        {selectedFinding && (
          <AIExplainerModal 
            finding={selectedFinding} 
            onClose={() => setSelectedFinding(null)} 
          />
        )}
      </AnimatePresence>

    </div>
  );
}
