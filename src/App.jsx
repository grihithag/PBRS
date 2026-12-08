import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  ChevronDown,
  Circle,
  Download,
  FileText,
  Gauge,
  HelpCircle,
  LayoutGrid,
  Menu,
  Network,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCog,
  Users,
  Zap,
} from 'lucide-react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import ReactFlow, { MarkerType } from 'reactflow';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import 'reactflow/dist/style.css';
import {
  appNodes,
  graphEdges,
  dashboardKpis,
  recentAlerts,
  riskTrend,
  riskyNodes,
  scenarios,
  recentReports,
  reportsByCategory,
  exposureTimeline,
  recommendationLibrary,
} from './data/mockData';
import { buildRecommendations } from './utils/recommendations';
import { getRiskLevel, computeRiskScore } from './utils/riskScore';
import { simulateBlastRadius, getNodeClassification } from './utils/blastRadius';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutGrid },
  { label: 'Data Flow', path: '/data-flow', icon: Network },
  { label: 'Simulations', path: '/simulations', icon: Gauge },
  { label: 'Reports', path: '/reports', icon: FileText },
  { label: 'Recommendations', path: '/recommendations', icon: ShieldCheck },
];

const dataDiscovery = ['Personal', 'Sensitive', 'Financial', 'System'];
const filterOptions = ['High Risk Only', 'Show Third Party', 'Encrypted Only'];
const sectionClass = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-soft';

function Sidebar({ searchTerm, setSearchTerm, filterState, setFilterState, onUpload, onAddSource }) {
  return (
    <aside className="w-72 shrink-0 border-r border-slate-200 bg-[#f8f7ff] p-5">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-500 font-bold text-white">
          PBRS
        </div>
        <div>
          <div className="text-lg font-bold text-slate-800">PBRS</div>
          <div className="text-xs text-slate-500">Privacy Blast Radius Simulator</div>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-violet-100 bg-violet-50 p-3 text-sm text-violet-700">
        <div className="mb-1 font-semibold">Search</div>
        <div className="flex items-center gap-2 rounded-lg border border-violet-200 bg-white px-2 py-2">
          <Search size={14} />
          <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search nodes..." className="w-full border-0 bg-transparent text-sm outline-none placeholder:text-slate-400" />
        </div>
      </div>

      <div className="mb-5">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Main</div>
        <nav className="space-y-1">
          {navItems.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-violet-600 text-white shadow-lg shadow-violet-200' : 'text-slate-600 hover:bg-white hover:text-slate-900'}`}>
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mb-5">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Data Discovery</div>
        <div className="space-y-1">
          {dataDiscovery.map((item) => (
            <button key={item} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-white">
              <span>{item}</span>
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700">{item === 'Personal' ? 14 : item === 'Sensitive' ? 6 : item === 'Financial' ? 2 : 5}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Filters</div>
        <div className="space-y-2">
          {filterOptions.map((option) => {
            const active = filterState === option;
            return (
              <button key={option} onClick={() => setFilterState((prev) => (prev === option ? 'All' : option))} className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition ${active ? 'border-violet-200 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-600'}`}>
                <span>{option}</span>
                <Circle size={8} className={active ? 'fill-violet-500 text-violet-500' : 'text-slate-300'} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-5">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Quick Actions</div>
        <div className="space-y-2">
          <button onClick={onUpload} className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <Upload size={14} /> Upload Application
          </button>
          <button onClick={onAddSource} className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <Plus size={14} /> Add Data Source
          </button>
          <button className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <Zap size={14} /> New Simulation
          </button>
        </div>
      </div>
    </aside>
  );
}

function AppHeader({ searchTerm, setSearchTerm, onOpenProfile, uploadedFileName, username, onLogout, onExport }) {
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
      <div className="flex items-center gap-3">
        <button className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 md:hidden">
          <Menu size={16} />
        </button>
        <div>
          <div className="text-2xl font-bold text-slate-800">PBRS</div>
          <div className="text-xs text-slate-500">Privacy Blast Radius Simulator</div>
        </div>
      </div>

      <div className="hidden flex-1 items-center justify-center px-8 md:flex">
        <div className="flex w-full max-w-xl items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
          <Search size={15} />
          <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search nodes, data, systems..." className="w-full border-0 bg-transparent outline-none placeholder:text-slate-400" />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden rounded-full border border-violet-100 bg-violet-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-700 md:block">{uploadedFileName ? uploadedFileName : 'Demo Ready'}</div>
        <button onClick={() => setShowNotifications((open) => !open)} className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600" aria-label="Open notifications">
          <Bell size={16} />
          <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
        </button>
        {showNotifications && (
          <div className="absolute right-24 top-16 z-20 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <strong className="text-sm text-slate-800">Notifications</strong>
              <span className="rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">3 new</span>
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              <div className="rounded-xl bg-red-50 p-3"><span className="font-semibold text-red-700">High risk:</span> Analytics API needs review.</div>
              <div className="rounded-xl bg-amber-50 p-3"><span className="font-semibold text-amber-700">Vendor alert:</span> Transfer scope changed.</div>
              <div className="rounded-xl bg-violet-50 p-3"><span className="font-semibold text-violet-700">Scan complete:</span> 2 new flows detected.</div>
            </div>
          </div>
        )}
        <button className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600" aria-label="Open help">
          <HelpCircle size={16} />
        </button>
        <button onClick={onOpenProfile} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-left">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 font-semibold text-violet-700">{username?.charAt(0)?.toUpperCase() || 'A'}</div>
          <div className="hidden sm:block">
            <div className="text-sm font-semibold text-slate-700">{username || 'Admin'}</div>
            <div className="text-[11px] text-slate-500">Security</div>
          </div>
        </button>
        <button onClick={onExport} className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 sm:inline-flex">
          <Download size={14} /> Export
        </button>
        <button onClick={onLogout} className="hidden rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 sm:inline-flex">
          Logout
        </button>
      </div>
    </header>
  );
}

function StatCard({ title, value, tag, accent = 'violet', subtitle }) {
  const accentMap = {
    red: 'bg-red-50 text-red-600',
    orange: 'bg-orange-50 text-orange-600',
    violet: 'bg-violet-50 text-violet-600',
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-medium text-slate-500">{title}</div>
        <div className={`rounded-full px-2 py-1 text-[10px] font-bold ${accentMap[accent]}`}>{tag}</div>
      </div>
      <div className="mb-1 text-3xl font-bold text-slate-800">{value}</div>
      {subtitle && <div className="text-xs text-slate-400">{subtitle}</div>}
    </div>
  );
}

function DashboardPage({ profile, dataSources, recentUploads }) {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-violet-100 bg-gradient-to-r from-violet-50 via-white to-indigo-50 p-6 shadow-soft">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-violet-700">Dashboard</div>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">Welcome, {profile.name.split(' ')[0]}!</h1>
            <p className="mt-2 text-slate-500">Here&apos;s your privacy risk overview</p>
          </div>
          <div className="rounded-2xl border border-violet-200 bg-white p-3 text-violet-700">
            <ShieldCheck size={22} />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {dashboardKpis.map((item, index) => (
          <StatCard key={item.label} title={item.label} value={item.value} tag={item.trend} accent={index % 2 === 0 ? 'red' : index === 1 ? 'violet' : index === 2 ? 'blue' : index === 3 ? 'orange' : 'red'} subtitle={item.label === 'Privacy Risk Score' ? 'High Risk' : undefined} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className={sectionClass}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Data Flow Overview</h2>
            <button className="text-sm font-medium text-violet-600">View all</button>
          </div>
          <MiniFlowGraph />
        </div>

        <div className={sectionClass}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Risk Trend</h2>
            <span className="rounded-full bg-violet-50 px-2 py-1 text-xs font-medium text-violet-700">82 / 100</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={riskTrend}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={3} dot={{ r: 4, fill: '#7c3aed' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className={sectionClass}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Top Risky Nodes</h2>
          </div>
          <div className="space-y-3">
            {riskyNodes.map((node, idx) => (
              <div key={node.name} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-xs font-bold text-violet-700">{idx + 1}</div>
                  <div>
                    <div className="font-medium text-slate-700">{node.name}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${node.level === 'High' ? 'bg-red-100 text-red-600' : node.level === 'Medium' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>{node.level}</span>
                  <span className="text-sm font-semibold text-slate-700">{node.score}/100</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className={sectionClass}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Alerts</h2>
            </div>
            <div className="space-y-3">
              {recentAlerts.map((alert) => (
                <div key={alert} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <AlertTriangle className="mt-0.5 text-amber-500" size={16} />
                  <div className="text-sm text-slate-600">{alert}</div>
                </div>
              ))}
            </div>
          </div>

          <div className={sectionClass}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Profile Snapshot</h2>
              <UserCog size={18} className="text-violet-600" />
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              <div><span className="font-semibold text-slate-700">Name:</span> {profile.name}</div>
              <div><span className="font-semibold text-slate-700">Role:</span> {profile.role}</div>
              <div><span className="font-semibold text-slate-700">Department:</span> {profile.department}</div>
              <div><span className="font-semibold text-slate-700">MFA:</span> {profile.mfa}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className={sectionClass}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Connected Data Sources</h2>
            <Users size={18} className="text-violet-600" />
          </div>
          <div className="space-y-2">
            {dataSources.map((source, index) => (
              <div key={`${source}-${index}`} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                <span>{source}</span>
                <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-semibold text-emerald-700">Active</span>
              </div>
            ))}
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Recent Uploads</h2>
            <Upload size={18} className="text-violet-600" />
          </div>
          <div className="space-y-2">
            {recentUploads.length ? recentUploads.map((item) => (
              <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">{item}</div>
            )) : <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-sm text-slate-400">No files uploaded yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniFlowGraph() {
  const nodes = [
    { id: 'user-mini', position: { x: 0, y: 80 }, data: { label: 'User' } },
    { id: 'login-mini', position: { x: 140, y: 80 }, data: { label: 'Login API' } },
    { id: 'db-mini', position: { x: 300, y: 80 }, data: { label: 'User Database' } },
    { id: 'analytics-mini', position: { x: 500, y: 30 }, data: { label: 'Analytics API' } },
    { id: 'vendor-mini', position: { x: 700, y: 30 }, data: { label: 'Analytics Vendor' } },
    { id: 'email-mini', position: { x: 500, y: 180 }, data: { label: 'Email Service' } },
  ];

  const edges = [
    { id: 'e1', source: 'user-mini', target: 'login-mini' },
    { id: 'e2', source: 'login-mini', target: 'db-mini' },
    { id: 'e3', source: 'db-mini', target: 'analytics-mini' },
    { id: 'e4', source: 'analytics-mini', target: 'vendor-mini' },
    { id: 'e5', source: 'db-mini', target: 'email-mini' },
  ];

  return (
    <div className="h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.3 }} panOnDrag={false} zoomOnScroll={false} nodesDraggable={false} elementsSelectable={false} className="!bg-slate-50" proOptions={{ hideAttribution: true }} />
    </div>
  );
}

function DataFlowPage({ selectedNodeId, setSelectedNodeId, setBreachedNodeId, blastState, setBlastState, searchTerm, filterState }) {
  const nodeMap = new Map(appNodes.map((node) => [node.id, node]));
  const filteredNodes = appNodes.filter((node) => {
    const matches = !searchTerm || node.label.toLowerCase().includes(searchTerm.toLowerCase()) || node.dataFields.some((field) => field.toLowerCase().includes(searchTerm.toLowerCase()));
    if (!matches) return false;
    if (filterState === 'High Risk Only') return node.risk >= 70;
    if (filterState === 'Encrypted Only') return node.encryption.includes('Yes');
    return true;
  });

  const flowNodes = filteredNodes.map((node) => ({
    id: node.id,
    position: { x: node.x, y: node.y },
    data: {
      label: node.label,
      node,
      classification: blastState ? getNodeClassification(node.id, blastState) : selectedNodeId === node.id ? 'selected' : 'unaffected',
    },
    type: 'default',
    sourcePosition: 'right',
    targetPosition: 'left',
    style: {
      width: 150,
      borderRadius: 16,
      border: '1px solid #e2e8f0',
      background: selectedNodeId === node.id ? '#f3e8ff' : '#ffffff',
      boxShadow: '0 8px 20px rgba(15,23,42,0.06)',
      opacity: blastState && getNodeClassification(node.id, blastState) === 'unaffected' ? 0.38 : 1,
    },
  }));

  const flowEdges = graphEdges.filter((edge) => filteredNodes.some((node) => node.id === edge.source || node.id === edge.target)).map((edge) => {
    const sourceAffected = blastState && (blastState.affectedIds.includes(edge.source) || blastState.direct.includes(edge.source));
    const targetAffected = blastState && (blastState.affectedIds.includes(edge.target) || blastState.direct.includes(edge.target));
    const isAffected = Boolean(sourceAffected || targetAffected);

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      animated: Boolean(blastState && isAffected),
      type: 'smoothstep',
      markerEnd: { type: MarkerType.ArrowClosed, color: isAffected ? '#ef4444' : '#a78bfa' },
      style: {
        stroke: isAffected ? '#ef4444' : '#a78bfa',
        strokeWidth: isAffected ? 2.8 : 1.75,
        strokeDasharray: isAffected ? '8 6' : '0',
        opacity: blastState && !isAffected ? 0.35 : 1,
      },
      labelStyle: { fill: '#475569', fontSize: 11 },
    };
  });

  const node = nodeMap.get(selectedNodeId) || appNodes[0];

  const handleSimulate = () => {
    const result = simulateBlastRadius(selectedNodeId, graphEdges);
    setBlastState(result);
    setBreachedNodeId(selectedNodeId);
  };

  const riskScore = blastState ? computeRiskScore({ affectedCount: blastState.direct.length + blastState.downstream.length + blastState.thirdParty.length, sensitiveWeight: 4, financialWeight: 1, thirdPartyExposure: blastState.thirdParty.length, recordCount: 50000, directCount: blastState.direct.length, downstreamCount: blastState.downstream.length }) : 82;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.75fr_0.9fr]">
      <div className={sectionClass}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Architecture</div>
            <h1 className="mt-1 text-2xl font-bold text-slate-800">DATA FLOW MAP</h1>
          </div>
          <div className="flex items-center gap-2">
            <button className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600">Zoom - 100%</button>
            <button className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600">Zoom +</button>
            <button className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600">Layout</button>
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> System</div>
          <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-cyan-500" /> Database</div>
          <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Third Party</div>
          <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> User</div>
        </div>

        <div className="h-[680px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          <ReactFlow nodes={flowNodes} edges={flowEdges} fitView fitViewOptions={{ padding: 0.22 }} onNodeClick={(_, clickedNode) => setSelectedNodeId(clickedNode.id)} nodesDraggable={false} nodesConnectable={false} elementsSelectable panOnDrag className="!bg-slate-50" proOptions={{ hideAttribution: true }} />
        </div>
      </div>

      <div className="space-y-6">
        <div className={sectionClass}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Selected Node</div>
              <h2 className="mt-1 text-xl font-bold text-slate-800">{node.label}</h2>
            </div>
            <div className={`rounded-full px-2 py-1 text-[10px] font-bold ${node.risk >= 80 ? 'bg-red-100 text-red-600' : node.risk >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>{node.risk >= 80 ? 'HIGH RISK' : node.risk >= 60 ? 'MEDIUM' : 'LOW'}</div>
          </div>

          <div className="space-y-2 text-sm text-slate-600">
            <div><span className="font-semibold text-slate-700">Type:</span> {node.type}</div>
            <div><span className="font-semibold text-slate-700">Description:</span> {node.description}</div>
            <div><span className="font-semibold text-slate-700">Stores Data:</span> {node.storesData ? 'Yes' : 'No'}</div>
            <div><span className="font-semibold text-slate-700">Receives Data:</span> {node.receivesData ? 'Yes' : 'No'}</div>
            <div><span className="font-semibold text-slate-700">Connected To:</span> {node.connectedTo} Systems</div>
            <div><span className="font-semibold text-slate-700">Data Classification:</span> {node.dataClassification}</div>
            <div><span className="font-semibold text-slate-700">Encryption:</span> {node.encryption}</div>
            <div><span className="font-semibold text-slate-700">Records:</span> {node.records}</div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Data Flows (In/Out)</div>
            <div className="space-y-2 text-sm text-slate-600">
              <div><span className="font-semibold text-slate-700">From:</span> {node.id === 'analytics-api' ? 'User Database' : 'User'}</div>
              <div><span className="font-semibold text-slate-700">To:</span> {node.id === 'analytics-api' ? 'Analytics Vendor' : 'Login API'}</div>
              <div><span className="font-semibold text-slate-700">Data:</span> {node.dataFields.join(', ')}</div>
              <div><span className="font-semibold text-slate-700">Frequency:</span> High</div>
              <div><span className="font-semibold text-slate-700">Encryption:</span> TLS 1.3</div>
              <div><span className="font-semibold text-slate-700">Data Type:</span> {node.dataClassification}</div>
            </div>
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Simulation</div>
              <h2 className="mt-1 text-xl font-bold text-slate-800">SIMULATE BREACH</h2>
            </div>
          </div>
          <div className="mb-3 text-sm text-slate-600">Selected Node: <span className="font-semibold text-slate-800">{node.label}</span></div>
          <button onClick={handleSimulate} className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 font-semibold text-white shadow-lg shadow-violet-200 transition hover:from-violet-700 hover:to-indigo-700">SIMULATE BREACH</button>
        </div>

        {blastState && (
          <div className={sectionClass}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">BLAST RADIUS RESULT</h2>
              <span className="rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold uppercase text-red-700">{getRiskLevel(riskScore)}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Direct</div>
                <div className="mt-2 text-2xl font-bold text-slate-800">{blastState.direct.length}</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Downstream</div>
                <div className="mt-2 text-2xl font-bold text-slate-800">{blastState.downstream.length}</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Third Party</div>
                <div className="mt-2 text-2xl font-bold text-slate-800">{blastState.thirdParty.length}</div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-slate-600">Privacy Risk Score</div>
                <div className="text-2xl font-bold text-red-600">{riskScore} / 100</div>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-red-100">
                <div className="h-full rounded-full bg-gradient-to-r from-red-500 to-orange-400" style={{ width: `${riskScore}%` }} />
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-sm font-semibold text-slate-700">Affected Systems: {blastState.totalAffected}</div>
              <div className="mt-2 text-sm text-slate-600">Sensitive Fields: 4</div>
              <div className="mt-1 text-sm text-slate-600">Potential Records: 50,000</div>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-sm font-semibold text-slate-700">AFFECTED NODES ({blastState.totalAffected})</div>
              <div className="space-y-2">
                {blastState.direct.map((id) => (
                  <div key={id} className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm">
                    <span>{appNodes.find((n) => n.id === id)?.label}</span>
                    <span className="font-semibold text-red-700">Direct</span>
                  </div>
                ))}
                {blastState.downstream.map((id) => (
                  <div key={id} className="flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-sm">
                    <span>{appNodes.find((n) => n.id === id)?.label}</span>
                    <span className="font-semibold text-orange-700">Downstream</span>
                  </div>
                ))}
                {blastState.thirdParty.map((id) => (
                  <div key={id} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
                    <span>{appNodes.find((n) => n.id === id)?.label}</span>
                    <span className="font-semibold text-amber-700">Third-Party</span>
                  </div>
                ))}
              </div>
              <button className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-violet-700">View Full Path <ArrowRight size={15} /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SimulationsPage({ selectedNodeId, setSelectedNodeId, blastState, setBlastState, scenarioName, setScenarioName }) {
  const [activeScenario, setActiveScenario] = useState('analytics-breach');

  const score = blastState ? computeRiskScore({ affectedCount: blastState.direct.length + blastState.downstream.length + blastState.thirdParty.length, sensitiveWeight: 4, financialWeight: 1, thirdPartyExposure: blastState.thirdParty.length, recordCount: 50000, directCount: blastState.direct.length, downstreamCount: blastState.downstream.length }) : 82;

  const handleScenarioSelection = (id) => {
    const scenario = scenarios.find((item) => item.id === id);
    setActiveScenario(id);
    setScenarioName(scenario?.name || 'Analytics API Breach');
    setSelectedNodeId(scenario?.nodeId || 'analytics-api');
    setBlastState(simulateBlastRadius(scenario?.nodeId || 'analytics-api', graphEdges));
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_0.9fr]">
      <div className={sectionClass}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Simulation</div>
            <h1 className="mt-1 text-3xl font-bold text-slate-800">Simulations</h1>
          </div>
          <div className="flex gap-2">
            <button className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">+ New Scenario</button>
            <button className="rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white">▶ Run Simulation</button>
          </div>
        </div>

        <div className="mb-5 flex items-center gap-2 text-sm text-slate-500">
          {['1 Choose Scenario', '2 Select Breach Point', '3 Configure Impact', '4 View Results'].map((step, index) => (
            <div key={step} className="flex items-center gap-2">
              <div className="rounded-full border border-slate-300 bg-white px-2 py-1 text-xs font-semibold">{index + 1}</div>
              <span>{step}</span>
              {index < 3 && <ChevronDown size={12} className="rotate-[-90deg]" />}
            </div>
          ))}
        </div>

        <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {scenarios.map((scenario) => (
            <button key={scenario.id} onClick={() => handleScenarioSelection(scenario.id)} className={`rounded-xl border px-3 py-3 text-left transition ${activeScenario === scenario.id ? 'border-violet-200 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-600'}`}>
              <div className="font-semibold">{scenario.name}</div>
              <div className="mt-1 text-xs opacity-80">Node: {appNodes.find((node) => node.id === scenario.nodeId)?.label}</div>
            </button>
          ))}
        </div>

        <div className="h-[440px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          <MiniFlowGraph />
        </div>
      </div>

      <div className="space-y-6">
        <div className={sectionClass}>
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Details</div>
          <div className="space-y-3 text-sm text-slate-600">
            <div><span className="font-semibold text-slate-700">Scenario Name:</span> {scenarioName}</div>
            <div><span className="font-semibold text-slate-700">Breached Node:</span> {appNodes.find((node) => node.id === selectedNodeId)?.label}</div>
            <div><span className="font-semibold text-slate-700">Start Time:</span> {new Date().toLocaleString()}</div>
            <div><span className="font-semibold text-slate-700">Status:</span> {blastState ? 'Completed' : 'Ready'}</div>
            <div><span className="font-semibold text-slate-700">Risk Level:</span> <span className="font-bold text-red-600">High</span></div>
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 text-xl font-bold text-slate-800">Blast Radius Overview</div>
          <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-red-600">Risk Score</div>
            <div className="mt-2 text-3xl font-bold text-red-600">{score}</div>
          </div>
          <div className="mt-4 space-y-2 text-sm text-slate-600">
            <div className="flex justify-between"><span>Directly Affected</span><span className="font-semibold text-slate-800">{blastState ? blastState.direct.length : 1}</span></div>
            <div className="flex justify-between"><span>Downstream</span><span className="font-semibold text-slate-800">{blastState ? blastState.downstream.length : 2}</span></div>
            <div className="flex justify-between"><span>Third Party</span><span className="font-semibold text-slate-800">{blastState ? blastState.thirdParty.length : 1}</span></div>
            <div className="flex justify-between"><span>Unaffected</span><span className="font-semibold text-slate-800">{blastState ? blastState.unaffectedCount : 4}</span></div>
            <div className="flex justify-between"><span>Potential Records Exposed</span><span className="font-semibold text-slate-800">50,000+</span></div>
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 text-xl font-bold text-slate-800">Impact Timeline</div>
          <div className="space-y-3">
            {exposureTimeline.map((item, idx) => (
              <div key={item.time} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">{idx + 1}</div>
                  {idx < exposureTimeline.length - 1 && <div className="mt-1 h-10 w-px bg-slate-200" />}
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  <div className="font-semibold text-slate-700">{item.time}</div>
                  <div>{item.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ReportsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Insights</div>
          <h1 className="mt-1 text-3xl font-bold text-slate-800">Reports</h1>
        </div>
        <button className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white">+ New Report</button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard title="Total Reports" value="12" tag="All" accent="violet" />
        <StatCard title="High Risk Reports" value="5" tag="Priority" accent="red" />
        <StatCard title="Simulations Reported" value="8" tag="Live" accent="blue" />
        <StatCard title="Users Exposed" value="1,25,000" tag="Reach" accent="orange" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className={sectionClass}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Risk Summary</h2>
            <div className="flex gap-2 text-xs text-slate-500">
              {['All Reports', 'Simulation Reports', 'Compliance Reports', 'Data Flow Reports'].map((tab) => (
                <button key={tab} className="rounded-lg border border-slate-200 bg-white px-2 py-1">{tab}</button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reportsByCategory}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 text-xl font-bold text-slate-800">Top Exposed Data Categories</div>
          <div className="space-y-3">
            {reportsByCategory.map((cat) => (
              <div key={cat.name}>
                <div className="mb-1 flex justify-between text-sm text-slate-600">
                  <span>{cat.name}</span>
                  <span className="font-semibold">{cat.value}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400" style={{ width: `${Math.min(cat.value * 2, 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={sectionClass}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">Exposure Over Time</h2>
          <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700">Stable</span>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={riskTrend}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={sectionClass}>
        <div className="mb-4 text-xl font-bold text-slate-800">Recent Reports</div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-3 pr-4">Report</th>
                <th className="py-3 pr-4">Type</th>
                <th className="py-3 pr-4">System</th>
                <th className="py-3 pr-4">Risk</th>
                <th className="py-3 pr-4">Records</th>
                <th className="py-3 pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentReports.map((report) => (
                <tr key={report.title} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-medium text-slate-700">{report.title}</td>
                  <td className="py-3 pr-4 text-slate-500">{report.type}</td>
                  <td className="py-3 pr-4 text-slate-500">{report.system}</td>
                  <td className="py-3 pr-4 text-slate-700">{report.score}</td>
                  <td className="py-3 pr-4 text-slate-500">{report.records}</td>
                  <td className="py-3 pr-4">
                    <div className="flex gap-2">
                      <button className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">View</button>
                      <button className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">Download</button>
                      <button className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">Share</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function RecommendationsPage({ selectedNodeId }) {
  const recommendations = buildRecommendations(selectedNodeId);
  const nodeLabel = appNodes.find((node) => node.id === selectedNodeId)?.label || 'Analytics API';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Mitigation</div>
          <h1 className="mt-1 text-3xl font-bold text-slate-800">Recommendations</h1>
        </div>
        <button className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white">Regenerate Recommendations</button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard title="Overall Risk Score" value="82 / 100" tag="High" accent="red" />
        <StatCard title="Total Recommendations" value="12" tag="Active" accent="violet" />
        <StatCard title="Quick Wins" value="5" tag="Fast" accent="green" />
        <StatCard title="Completed" value="2" tag="Done" accent="blue" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className={sectionClass}>
          <div className="mb-4 flex gap-2 text-sm">
            {['All Recommendations', 'Quick Wins', 'By Category', 'By Severity'].map((tab) => (
              <button key={tab} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-600">{tab}</button>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 pr-4">Recommendation</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Severity</th>
                  <th className="py-3 pr-4">Impact</th>
                  <th className="py-3 pr-4">Effort</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {recommendations.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-medium text-slate-700">{item.title}</td>
                    <td className="py-3 pr-4 text-slate-500">{item.category}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${item.severity === 'High' ? 'bg-red-100 text-red-600' : item.severity === 'Medium' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>{item.severity}</span>
                    </td>
                    <td className="py-3 pr-4 text-slate-500">{item.impact}</td>
                    <td className="py-3 pr-4 text-slate-500">{item.effort}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${item.status === 'Completed' ? 'bg-green-100 text-green-600' : 'bg-violet-100 text-violet-600'}`}>{item.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className={sectionClass}>
          <div className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-800">
            <Sparkles className="text-violet-600" size={18} /> AI SUMMARY
          </div>
          <p className="text-sm text-slate-600">These recommendations are generated based on the simulated breach at <span className="font-semibold text-slate-800">{nodeLabel}</span>.</p>
          <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-800">Focus on Quick Wins first to reduce risk.</div>
          <div className="mt-4 space-y-3">
            {recommendations.slice(0, 3).map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                <div className="font-semibold text-slate-700">{item.title}</div>
                <div className="mt-1 text-xs text-slate-500">{item.category}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileModal({ profile, setProfile, onClose }) {
  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const handleSave = async () => {
    setProfile(draft);

    const token = localStorage.getItem('pbrs-token');
    if (token) {
      try {
        await fetch('http://localhost:5000/api/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(draft),
        });
      } catch (error) {
        // Ignore profile sync issues when MongoDB is not available.
      }
    }

    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Profile</div>
            <h3 className="mt-1 text-2xl font-bold text-slate-800">Manage Account</h3>
          </div>
          <button onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">Close</button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-600">
            <span className="mb-1 block font-medium text-slate-700">Full name</span>
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none" />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block font-medium text-slate-700">Role</span>
            <input value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none" />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block font-medium text-slate-700">Email</span>
            <input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none" />
          </label>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block font-medium text-slate-700">Department</span>
            <input value={draft.department} onChange={(e) => setDraft({ ...draft, department: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none" />
          </label>
        </div>

        <div className="mt-5 rounded-xl border border-violet-100 bg-violet-50 p-4 text-sm text-violet-800">
          <div className="font-semibold">Security status</div>
          <div className="mt-2 flex items-center justify-between">
            <span>MFA</span>
            <button onClick={() => setDraft({ ...draft, mfa: draft.mfa === 'Enabled' ? 'Disabled' : 'Enabled' })} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-violet-700">{draft.mfa}</button>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
          <button onClick={handleSave} className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white">Save Changes</button>
        </div>
      </div>
    </div>
  );
}

function UploadModal({ onClose, onUploadFile }) {
  const fileInputRef = useRef(null);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Files</div>
            <h3 className="mt-1 text-2xl font-bold text-slate-800">Upload Application</h3>
          </div>
          <button onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">Close</button>
        </div>

        <div className="rounded-2xl border border-dashed border-violet-300 bg-violet-50 p-6 text-center">
          <Upload className="mx-auto mb-3 text-violet-600" size={32} />
          <div className="text-lg font-semibold text-slate-800">Drop files here or browse</div>
          <div className="mt-2 text-sm text-slate-500">Supports .csv, .json, .txt, .zip, .xlsx</div>
        </div>

        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={onUploadFile} />

        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => fileInputRef.current?.click()} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Choose Files</button>
          <button onClick={onClose} className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white">Done</button>
        </div>
      </div>
    </div>
  );
}

function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ username: 'admin', password: 'privacy123' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const username = form.username.trim();
    const password = form.password.trim();

    if (!username || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const endpoint = isRegisterMode ? 'http://localhost:5000/api/register' : 'http://localhost:5000/api/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || 'Authentication failed');
      }

      localStorage.setItem('pbrs-token', payload.token || '');
      localStorage.setItem('pbrs-user', JSON.stringify(payload.user || { username }));
      onLogin(payload.user?.username || username);
    } catch (err) {
      setError(err.message || 'Unable to authenticate user.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError('');
    onLogin('Google User');
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-500 text-xl font-bold text-white">
            PBRS
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-violet-600">Secure Access</div>
          <h1 className="mt-2 text-3xl font-bold text-slate-800">{isRegisterMode ? 'Create account' : 'Welcome back'}</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in with Google or use your username and password.</p>
        </div>

        <button type="button" onClick={handleGoogleLogin} className="google-button">
          <span className="google-mark">G</span>
          Continue with Google
        </button>

        <div className="divider"><span>or</span></div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm text-slate-600">
            <span className="mb-1.5 block font-medium text-slate-700">Username</span>
            <input
              type="text"
              value={form.username}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-slate-800 outline-none transition focus:border-violet-300 focus:bg-white"
              placeholder="Enter username"
            />
          </label>

          <label className="block text-sm text-slate-600">
            <span className="mb-1.5 block font-medium text-slate-700">Password</span>
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-slate-800 outline-none transition focus:border-violet-300 focus:bg-white"
              placeholder="Enter password"
            />
          </label>

          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

          <div className="rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-xs text-violet-700">
            {isRegisterMode ? 'Create a username and password to save your profile in MongoDB.' : 'Demo credentials: username = admin, password = privacy123'}
          </div>

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-70">
            {loading ? (isRegisterMode ? 'Creating account...' : 'Signing in...') : (isRegisterMode ? 'Create Account' : 'Sign In with Username')}
          </button>

          <button type="button" onClick={() => setIsRegisterMode((prev) => !prev)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">
            {isRegisterMode ? 'Already have an account? Sign in' : 'Need an account? Register'}
          </button>
        </form>
      </div>
    </div>
  );
}

function AppLayout({ username, onLogout }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState('All');
  const [selectedNodeId, setSelectedNodeId] = useState('analytics-api');
  const [breachedNodeId, setBreachedNodeId] = useState('analytics-api');
  const [blastState, setBlastState] = useState(() => simulateBlastRadius('analytics-api', graphEdges));
  const [scenarioName, setScenarioName] = useState('Analytics API Breach');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [recentUploads, setRecentUploads] = useState(['customer_profile_export.csv', 'auth_audit_2026.json']);
  const [dataSources, setDataSources] = useState(['Customer Data Lake', 'Analytics Export', 'Payment Ledger', 'Email Event Stream']);
  const [profile, setProfile] = useState({
    name: 'Ava Patel',
    role: 'Senior Privacy Engineer',
    department: 'Privacy & Risk',
    email: 'ava.patel@demo.com',
    mfa: 'Enabled',
  });

  useEffect(() => {
    const savedProfile = localStorage.getItem('pbrs-profile');
    const savedDataSources = localStorage.getItem('pbrs-data-sources');
    const savedUploads = localStorage.getItem('pbrs-recent-uploads');
    const savedFileName = localStorage.getItem('pbrs-uploaded-file');

    if (savedProfile) setProfile(JSON.parse(savedProfile));
    if (savedDataSources) setDataSources(JSON.parse(savedDataSources));
    if (savedUploads) setRecentUploads(JSON.parse(savedUploads));
    if (savedFileName) setUploadedFileName(savedFileName);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('pbrs-token');
    if (!token) return;

    fetch('http://localhost:5000/api/profile', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json();
        if (payload.profile) setProfile((prev) => ({ ...prev, ...payload.profile }));
      })
      .catch(() => undefined);

    fetch('http://localhost:5000/api/uploads', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json();
        if (payload.uploads?.length) {
          setRecentUploads(payload.uploads.slice(0, 5));
          setUploadedFileName(payload.uploads[0]);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    localStorage.setItem('pbrs-profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('pbrs-data-sources', JSON.stringify(dataSources));
  }, [dataSources]);

  useEffect(() => {
    localStorage.setItem('pbrs-recent-uploads', JSON.stringify(recentUploads));
  }, [recentUploads]);

  useEffect(() => {
    localStorage.setItem('pbrs-uploaded-file', uploadedFileName);
  }, [uploadedFileName]);

  useEffect(() => {
    const activeNode = appNodes.find((node) => node.id === selectedNodeId);
    if (!activeNode) return;
    setScenarioName(activeNode.label === 'Analytics API' ? 'Analytics API Breach' : `${activeNode.label} Breach`);
  }, [selectedNodeId]);

  const handleUploadFile = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const fileNames = files.map((file) => file.name);
    setUploadedFileName(fileNames[0]);
    setRecentUploads((prev) => [...fileNames, ...prev].slice(0, 5));

    const token = localStorage.getItem('pbrs-token');
    if (token) {
      for (const fileName of fileNames) {
        try {
          await fetch('http://localhost:5000/api/uploads', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ fileName }),
          });
        } catch (error) {
          // Ignore backend save failures for demo uploads when MongoDB is unavailable.
        }
      }
    }

    setShowUploadModal(false);
  };

  const handleAddSource = () => {
    setDataSources((prev) => [...prev, `New Source ${prev.length + 1}`]);
  };

  const handleExport = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      profile,
      dataSources,
      recentUploads,
      selectedNode: appNodes.find((node) => node.id === selectedNodeId)?.label,
      riskScore: blastState ? computeRiskScore({ affectedCount: blastState.direct.length + blastState.downstream.length + blastState.thirdParty.length, sensitiveWeight: 4, financialWeight: 1, thirdPartyExposure: blastState.thirdParty.length, recordCount: 50000, directCount: blastState.direct.length, downstreamCount: blastState.downstream.length }) : 82,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pbrs-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-800">
      <Sidebar searchTerm={searchTerm} setSearchTerm={setSearchTerm} filterState={filterState} setFilterState={setFilterState} onUpload={() => setShowUploadModal(true)} onAddSource={handleAddSource} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader searchTerm={searchTerm} setSearchTerm={setSearchTerm} onOpenProfile={() => setShowProfileModal(true)} uploadedFileName={uploadedFileName} username={username} onLogout={onLogout} onExport={handleExport} />
        <main className="flex-1 p-6">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage profile={profile} dataSources={dataSources} recentUploads={recentUploads} />} />
            <Route path="/data-flow" element={<DataFlowPage selectedNodeId={selectedNodeId} setSelectedNodeId={setSelectedNodeId} setBreachedNodeId={setBreachedNodeId} blastState={blastState} setBlastState={setBlastState} searchTerm={searchTerm} filterState={filterState} />} />
            <Route path="/simulations" element={<SimulationsPage selectedNodeId={selectedNodeId} setSelectedNodeId={setSelectedNodeId} blastState={blastState} setBlastState={setBlastState} scenarioName={scenarioName} setScenarioName={setScenarioName} />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/recommendations" element={<RecommendationsPage selectedNodeId={selectedNodeId} />} />
          </Routes>
        </main>
      </div>

      {showProfileModal && <ProfileModal profile={profile} setProfile={setProfile} onClose={() => setShowProfileModal(false)} />}
      {showUploadModal && <UploadModal onClose={() => setShowUploadModal(false)} onUploadFile={handleUploadFile} />}
    </div>
  );
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('pbrs-logged-in') === 'true');
  const [username, setUsername] = useState(() => localStorage.getItem('pbrs-username') || '');

  useEffect(() => {
    localStorage.setItem('pbrs-logged-in', String(isLoggedIn));
  }, [isLoggedIn]);

  useEffect(() => {
    localStorage.setItem('pbrs-username', username);
  }, [username]);

  const handleLogout = () => {
    localStorage.removeItem('pbrs-token');
    localStorage.removeItem('pbrs-user');
    setUsername('');
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {
    return <LoginPage onLogin={(value) => { setUsername(value); setIsLoggedIn(true); }} />;
  }

  return <AppLayout username={username} onLogout={handleLogout} />;
}
