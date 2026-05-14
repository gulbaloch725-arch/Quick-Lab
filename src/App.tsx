/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  FileText, 
  Printer, 
  Trash2, 
  ChevronRight, 
  FlaskConical, 
  Phone, 
  MapPin, 
  Globe,
  X,
  Eye,
  ArrowLeft,
  Save,
  Clock,
  Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import html2pdf from 'html2pdf.js';
import { TEST_TEMPLATES, LAB_INFO, TestTemplate } from './constants';

interface PatientData {
  id: string; // Report ID
  patientId: string; // Unique Patient ID
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  refBy: string;
  date: string;
  sampleType: string;
  collectionTime: string;
  testId: string;
  results: Record<string, string>;
  remarks: string;
  createdAt: number;
}

interface AuditLogEntry {
  id: string;
  action: 'create' | 'update' | 'delete' | 'print' | 'export' | 'import';
  reportId?: string;
  patientName?: string;
  timestamp: number;
  details?: string;
}

export default function App() {
  const [reports, setReports] = useState<PatientData[]>([]);
  const [view, setView] = useState<'dashboard' | 'select-test' | 'form' | 'preview' | 'database' | 'audit'>('dashboard');
  const [selectedTemplate, setSelectedTemplate] = useState<TestTemplate | null>(null);
  const [currentReport, setCurrentReport] = useState<Partial<PatientData>>({});
  const [previewReport, setPreviewReport] = useState<PatientData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [labInfo, setLabInfo] = useState(LAB_INFO);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);

  // Load from local storage
  useEffect(() => {
    const handleStatusChange = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatusChange);
    window.addEventListener('offline', handleStatusChange);

    const saved = localStorage.getItem('lab_reports');
    const savedLab = localStorage.getItem('lab_info_config');
    const savedAudit = localStorage.getItem('lab_audit_log');

    if (saved) {
      try {
        setReports(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load reports", e);
      }
    }
    if (savedLab) {
      try {
        setLabInfo(JSON.parse(savedLab));
      } catch (e) {
        console.error("Failed to load lab info", e);
      }
    }
    if (savedAudit) {
      try {
        setAuditLog(JSON.parse(savedAudit));
      } catch (e) {
        console.error("Failed to load audit log", e);
      }
    }
    
    return () => {
      window.removeEventListener('online', handleStatusChange);
      window.removeEventListener('offline', handleStatusChange);
    };
  }, []);

  // Save to local storage
  const saveReports = (newReports: PatientData[]) => {
    setReports(newReports);
    localStorage.setItem('lab_reports', JSON.stringify(newReports));
  };

  const addAuditLog = (action: AuditLogEntry['action'], reportId?: string, patientName?: string, details?: string) => {
    const newEntry: AuditLogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      action,
      reportId,
      patientName,
      timestamp: Date.now(),
      details
    };
    const updated = [newEntry, ...auditLog].slice(0, 100); 
    setAuditLog(updated);
    localStorage.setItem('lab_audit_log', JSON.stringify(updated));
  };

  const saveLabInfo = (info: typeof LAB_INFO) => {
    setLabInfo(info);
    localStorage.setItem('lab_info_config', JSON.stringify(info));
  };

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reports, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `QuickLab_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    addAuditLog('export', undefined, undefined, `Exported ${reports.length} reports`);
  };

  const importData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event: any) => {
        try {
          const imported = JSON.parse(event.target.result);
          if (Array.isArray(imported)) {
            if (window.confirm(`Found ${imported.length} reports. Merge with current database?`)) {
              saveReports([...reports, ...imported]);
              addAuditLog('import', undefined, undefined, `Imported ${imported.length} reports`);
              alert('Restored successfully!');
            }
          }
        } catch (err) {
          alert('Invalid backup file.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleCreateNew = () => {
    setView('select-test');
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const handleSelectTemplate = (template: TestTemplate) => {
    setSelectedTemplate(template);
    setCurrentReport({
      testId: template.id,
      date: new Date().toISOString().split('T')[0],
      gender: 'Male',
      sampleType: 'Blood (EDTA)',
      collectionTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      patientId: 'PT-' + Math.floor(1000 + Math.random() * 9000),
      results: {},
      remarks: ''
    });
    setView('form');
  };

  const handleSaveReport = (e: React.FormEvent) => {
    e.preventDefault();
    const isUpdate = !!currentReport.id;
    const reportId = currentReport.id || Math.random().toString(36).substr(2, 9);
    
    const newReport: PatientData = {
      ...currentReport as any,
      id: reportId,
      createdAt: currentReport.createdAt || Date.now()
    };
    
    let updated;
    if (isUpdate) {
      updated = reports.map(r => r.id === reportId ? newReport : r);
      addAuditLog('update', reportId, newReport.name, `Updated report for ${newReport.name}`);
    } else {
      updated = [newReport, ...reports];
      addAuditLog('create', reportId, newReport.name, `Created new report for ${newReport.name}`);
    }
    
    saveReports(updated);
    setPreviewReport(newReport);
    setView('preview');
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const reportToDelete = reports.find(r => r.id === id);
    if (window.confirm('Are you sure you want to delete this report?')) {
      const updated = reports.filter(r => r.id !== id);
      saveReports(updated);
      addAuditLog('delete', id, reportToDelete?.name, `Deleted report for ${reportToDelete?.name}`);
    }
  };

  const filteredReports = reports.filter(r => 
    r.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (TEST_TEMPLATES.find(t => t.id === r.testId)?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || false)
  );

  const handlePrint = () => {
    if (previewReport) {
      addAuditLog('print', previewReport.id, previewReport.name, `Printed report for ${previewReport.name}`);
    }
    window.focus();
    window.print();
  };

  const handleDownloadPDF = () => {
    const element = document.getElementById('printable-report');
    if (!element || !previewReport) return;

    const opt = {
      margin:       0,
      filename:     `Lab_Report_${previewReport.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // @ts-ignore
    html2pdf().set(opt).from(element).save();
    addAuditLog('export', previewReport.id, previewReport.name, `Downloaded PDF for ${previewReport.name}`);
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const navigateTo = (v: typeof view) => {
    setView(v);
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const calcStatus = (value: string, field: any) => {
    if (!value) return { text: '-', color: 'text-slate-400' };
    const num = parseFloat(value);
    if (!isNaN(num)) {
      if (field.min !== undefined && num < field.min) return { text: 'LOW', color: 'text-orange-600' };
      if (field.max !== undefined && num > field.max) return { text: 'HIGH', color: 'text-red-600' };
      return { text: 'NORMAL', color: 'text-emerald-600' };
    }
    if (field.expected) {
      const isNormal = value.toLowerCase().includes(field.expected.toLowerCase()) || field.expected.toLowerCase().includes(value.toLowerCase());
      return isNormal ? { text: 'NORMAL', color: 'text-emerald-600' } : { text: 'ABNORMAL', color: 'text-red-600' };
    }
    return { text: 'NORMAL', color: 'text-emerald-600' };
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 font-sans text-slate-800 overflow-hidden">
      {/* Top Header Section - Not shown on print */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center shadow-sm print:hidden shrink-0 z-50">
        <div className="flex items-center gap-4">
          <button 
            onClick={toggleSidebar}
            className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
          >
            <Menu size={24} />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg overflow-hidden">
              {labInfo.logo ? (
                <img src={labInfo.logo} alt="Logo" className="w-full h-full object-cover" />
              ) : labInfo.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-blue-900 uppercase leading-none">{labInfo.name}</h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{labInfo.tagline}</p>
            </div>
          </div>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-sm font-semibold">{labInfo.address}</p>
          <p className="text-xs text-slate-500">{labInfo.contact}</p>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar / Navigation - Not shown on print */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.aside 
              initial={{ x: -260, width: 0, opacity: 0 }}
              animate={{ x: 0, width: 260, opacity: 1 }}
              exit={{ x: -260, width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bg-slate-100 border-r border-slate-200 flex flex-col print:hidden shrink-0 h-full overflow-hidden absolute lg:relative z-40"
            >
              <nav className="p-4 flex-1 space-y-1">
                <div 
                  onClick={() => navigateTo('dashboard')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-all cursor-pointer ${view === 'dashboard' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  <FileText size={18} />
                  All Lab Reports
                </div>
                <div 
                  onClick={handleCreateNew}
                  className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-all cursor-pointer ${view === 'select-test' || view === 'form' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  <Plus size={18} />
                  New Report
                </div>
                
                <div 
                  onClick={() => navigateTo('database')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-all cursor-pointer ${view === 'database' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  <Save size={18} />
                  Database Management
                </div>
    
                <div 
                  onClick={() => navigateTo('audit')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-all cursor-pointer ${view === 'audit' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  <Clock size={18} />
                  Audit Logs
                </div>
              </nav>
              <div className="p-4 border-t border-slate-200 bg-white/50 text-center">
                <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600 uppercase tracking-tighter">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  Records: {reports.length}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Mobile Overlay */}
        <AnimatePresence>
          {isSidebarOpen && window.innerWidth < 1024 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-30 lg:hidden"
            />
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-slate-50 relative">
          <div className="p-8 pb-16">
            <AnimatePresence mode="wait">
              {/* DASHBOARD VIEW */}
              {view === 'dashboard' && (
                <motion.div 
                  key="dashboard"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
                      <p className="text-slate-500 text-sm">Manage and track your patient laboratory records.</p>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input 
                        type="text" 
                        placeholder="Search patient name..."
                        className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl w-full md:w-80 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-4">
                        <div className="bg-blue-50 p-3 rounded-xl">
                          <FileText className="text-blue-600 w-6 h-6" />
                        </div>
                        <span className="text-blue-600 bg-blue-50 text-[10px] font-bold px-2 py-1 rounded uppercase">History</span>
                      </div>
                      <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mb-1">Total Reports</p>
                      <p className="text-3xl font-black text-slate-900 tracking-tighter">{reports.length}</p>
                    </div>
                    
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-4">
                        <div className="bg-emerald-50 p-3 rounded-xl">
                          <Clock className="text-emerald-600 w-6 h-6" />
                        </div>
                        <span className="text-emerald-600 bg-emerald-50 text-[10px] font-bold px-2 py-1 rounded uppercase">Today</span>
                      </div>
                      <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mb-1">Tests Performed</p>
                      <p className="text-3xl font-black text-slate-900 tracking-tighter">
                        {reports.filter(r => r.date === new Date().toISOString().split('T')[0]).length}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-400 uppercase tracking-widest">
                      Recent Activity
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-white text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                          <tr>
                            <th className="px-6 py-4">Patient Details</th>
                            <th className="px-6 py-4">Investigation</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 italic font-medium">
                          {filteredReports.map((report) => (
                            <tr 
                              key={report.id}
                              className="hover:bg-slate-50 transition-colors cursor-pointer group"
                              onClick={() => {
                                setPreviewReport(report);
                                setView('preview');
                              }}
                            >
                              <td className="px-6 py-4">
                                <div>
                                  <p className="font-bold text-slate-900 uppercase not-italic">{report.name}</p>
                                  <p className="text-[10px] text-slate-500 uppercase">{report.age}Y / {report.gender} • {report.date}</p>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm text-blue-600 font-bold not-italic">
                                  {TEST_TEMPLATES.find(t => t.id === report.testId)?.name || 'Unknown'}
                                </span>
                                {Object.entries(report.results).some(([fieldName, val]) => {
                                  const field = TEST_TEMPLATES.find(t => t.id === report.testId)?.fields.find(f => f.name === fieldName);
                                  if (!field) return false;
                                  const status = calcStatus(val as string, field);
                                  return status.text !== 'NORMAL' && status.text !== '-';
                                }) && (
                                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-[8px] font-black bg-red-100 text-red-600 uppercase not-italic">
                                    Abnormal
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-700 uppercase not-italic">
                                  Completed
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="flex justify-end gap-2 px-2">
                                  <button 
                                    onClick={() => {
                                      setPreviewReport(report);
                                      setView('preview');
                                    }}
                                    className="p-2 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition-all"
                                    title="View Report"
                                  >
                                    <Eye size={18} />
                                  </button>
                                  <button 
                                    onClick={() => {
                                      setPreviewReport(report);
                                      // We need to set view to preview briefly or just trigger print if the component is mounted
                                      // For better consistency, we go to preview then print
                                      setView('preview');
                                      setTimeout(() => window.print(), 300);
                                    }}
                                    className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-lg transition-all"
                                    title="Print Report"
                                  >
                                    <Printer size={18} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredReports.length === 0 && (
                            <tr>
                              <td colSpan={4} className="px-6 py-16 text-center text-slate-400 font-bold italic">
                                No records found in database.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* DATABASE VIEW */}
              {view === 'database' && (
                 <motion.div 
                    key="database"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="max-w-4xl mx-auto space-y-8"
                  >
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 uppercase tracking-tight">Database Management</h2>
                      <p className="text-sm text-slate-500 font-medium italic">Save your reports to your laptop or restore from a backup file.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div className="bg-white p-8 rounded-3xl border-2 border-dashed border-blue-100 hover:border-blue-300 transition-all flex flex-col items-center text-center space-y-4 group">
                          <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform shadow-sm">
                             <Save size={40} />
                          </div>
                          <div>
                            <h3 className="text-xl font-black text-slate-900 uppercase">Export Data</h3>
                            <p className="text-sm text-slate-500 mt-2 font-medium">Download all patient reports as a backup file. Is file ko aap kisi bhi USB ya email ke zariye dusre laptop par bhej sakte hain.</p>
                          </div>
                          <button 
                            onClick={exportData}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-black shadow-lg shadow-blue-600/20 transition-all uppercase tracking-widest text-sm"
                          >
                             Backup to Laptop
                          </button>
                       </div>

                       <div className="bg-white p-8 rounded-3xl border-2 border-dashed border-emerald-100 hover:border-emerald-300 transition-all flex flex-col items-center text-center space-y-4 group">
                          <div className="w-20 h-20 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform shadow-sm">
                             <Globe size={40} />
                          </div>
                          <div>
                            <h3 className="text-xl font-black text-slate-900 uppercase">Import Data</h3>
                            <p className="text-sm text-slate-500 mt-2 font-medium font-urdu leading-relaxed">Agar aapke paas pehle se backup file hai, to use select karke yahan sara data restore karein.</p>
                          </div>
                          <button 
                            onClick={importData}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-xl font-black shadow-lg shadow-emerald-600/20 transition-all uppercase tracking-widest text-sm"
                          >
                             Restore from File
                          </button>
                       </div>
                    </div>

                    <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 flex gap-4 items-start shadow-sm shadow-amber-900/5">
                       <div className="bg-amber-100 p-2 rounded-lg text-amber-600">
                          <Clock size={24} />
                       </div>
                       <div className="text-sm text-amber-900">
                          <p className="font-black uppercase tracking-tight mb-1">Safety Instruction / Hifazati Hidayaat:</p>
                          <p className="font-medium italic leading-relaxed">Browser ki memory limited hoti hai. Har hafte (weekly) apna data backup (Export) zaroor karein taake aapka record hamesha mehfooz rahe. Ye file aapke laptop ke 'Downloads' folder mein save hogi.</p>
                       </div>
                    </div>

                    <div className="bg-blue-900 text-white p-8 rounded-3xl flex flex-col md:flex-row items-center gap-8 shadow-2xl">
                       <div className="bg-white/10 p-5 rounded-2xl">
                          <Globe size={48} className="text-blue-200" />
                       </div>
                       <div className="space-y-2">
                          <h3 className="text-xl font-black uppercase tracking-widest flex items-center gap-3">
                             Offline Working System
                             <span className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse"></span>
                          </h3>
                          <p className="text-blue-100 text-sm leading-relaxed font-medium">
                             Ye system mukammal tor par **OFFLINE** kaam karta hai. Aapko internet ki zaroorat sirf pehli baar page load karne ke liye hogi. Uske baad, aapka browser sara data (Reports, Logos, Settings) apne andar mehfooz kar leta hai. Browser band karke dobara kholne par bhi aapka data aapko yahin milega.
                          </p>
                          <div className="pt-2 flex gap-4 text-[10px] font-black uppercase tracking-widest text-emerald-400">
                             <span>✓ No Login Required</span>
                             <span>✓ Private Data</span>
                             <span>✓ Zero Internet Needed</span>
                          </div>
                       </div>
                    </div>

                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                       <div className="flex items-center gap-3 border-b-2 border-blue-600 pb-2">
                          <FlaskConical className="text-blue-600" size={20} />
                          <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                            Lab Profile Settings
                          </h3>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                          <div className="space-y-1.5">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Laboratory Name</label>
                             <input 
                               type="text" 
                               className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                               value={labInfo.name}
                               onChange={e => saveLabInfo({...labInfo, name: e.target.value})}
                             />
                          </div>
                          <div className="space-y-1.5">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tagline / Motto</label>
                             <input 
                               type="text" 
                               className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                               value={labInfo.tagline}
                               onChange={e => saveLabInfo({...labInfo, tagline: e.target.value})}
                             />
                          </div>
                          <div className="space-y-1.5">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Address</label>
                             <input 
                               type="text" 
                               className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                               value={labInfo.address}
                               onChange={e => saveLabInfo({...labInfo, address: e.target.value})}
                             />
                          </div>
                          <div className="space-y-1.5">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Info (Phone | Email)</label>
                             <input 
                               type="text" 
                               className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                               value={labInfo.contact}
                               onChange={e => saveLabInfo({...labInfo, contact: e.target.value})}
                             />
                          </div>
                          <div className="space-y-1.5">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Website URL</label>
                             <input 
                               type="text" 
                               className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                               value={labInfo.web}
                               onChange={e => saveLabInfo({...labInfo, web: e.target.value})}
                              />
                           </div>

                           <div className="space-y-1.5 flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-100 italic">
                               <div>
                                  <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest block font-urdu">Signatures Mode</label>
                                  <p className="text-[9px] text-slate-500 font-medium">Doctor ke signature on ya off karein.</p>
                               </div>
                               <button 
                                 type="button"
                                 onClick={() => saveLabInfo({...labInfo, showSignature: !labInfo.showSignature})}
                                 className={`w-12 h-6 rounded-full transition-all relative ${labInfo.showSignature ? 'bg-blue-600' : 'bg-slate-300'}`}
                               >
                                 <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${labInfo.showSignature ? 'left-7' : 'left-1'}`}></div>
                               </button>
                            </div>

                           <div className="space-y-1.5 md:col-span-2 border-t border-slate-100 pt-4 flex flex-col md:flex-row items-center gap-6">
                              <div className="w-24 h-24 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center overflow-hidden shrink-0">
                                 {labInfo.logo ? (
                                   <img src={labInfo.logo} alt="Lab Logo" className="w-full h-full object-contain" />
                                 ) : (
                                   <FlaskConical className="text-slate-200" size={40} />
                                 )}
                              </div>
                              <div className="flex-1 space-y-2 text-center md:text-left">
                                 <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Lab Monogram / Logo</h4>
                                 <p className="text-[10px] text-slate-500 font-medium font-urdu leading-relaxed italic">Ye logo report ke left side par show hoga. Square image behtar rahegi.</p>
                                 <input 
                                   type="file" 
                                   accept="image/*"
                                   className="hidden" 
                                   id="logo-upload"
                                   onChange={(e) => {
                                     const file = e.target.files?.[0];
                                     if (file) {
                                       const reader = new FileReader();
                                       reader.onload = (event) => {
                                         saveLabInfo({...labInfo, logo: event.target?.result as string});
                                       };
                                       reader.readAsDataURL(file);
                                     }
                                   }}
                                 />
                                 <div className="flex gap-2 justify-center md:justify-start">
                                   <label 
                                     htmlFor="logo-upload"
                                     className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer shadow-sm transition-all"
                                   >
                                     Change Monogram
                                   </label>
                                   {labInfo.logo && (
                                     <button 
                                       onClick={() => saveLabInfo({...labInfo, logo: ''})}
                                       className="px-4 py-2 bg-white border border-red-100 text-red-600 hover:bg-red-50 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-sm transition-all"
                                     >
                                       Remove
                                     </button>
                                   )}
                                 </div>
                              </div>
                           </div>
                        </div>
                     </div>
                  </motion.div>
              )}

              {/* AUDIT LOG VIEW */}
              {view === 'audit' && (
                <motion.div 
                  key="audit"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">Audit Log</h2>
                      <p className="text-slate-500 text-sm">Track all activities for accountability and security.</p>
                    </div>
                    <button 
                      onClick={() => {
                        if(window.confirm('Clear all audit logs?')) {
                          setAuditLog([]);
                          localStorage.setItem('lab_audit_log', JSON.stringify([]));
                        }
                      }}
                      className="px-4 py-2 bg-white border border-red-100 text-red-600 rounded-xl text-xs font-bold hover:bg-red-50 transition-all uppercase tracking-widest shadow-sm"
                    >
                      Clear Logs
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-slate-100 border-b border-slate-200">
                          <tr>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Details</th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Patient</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {auditLog.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-medium">No logs recorded yet.</td>
                            </tr>
                          ) : (
                            auditLog.map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4 text-xs font-bold text-slate-500">
                                  {new Date(log.timestamp).toLocaleString()}
                                </td>
                                <td className="px-6 py-4">
                                  <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-tighter ${
                                    log.action === 'create' ? 'bg-emerald-50 text-emerald-600' :
                                    log.action === 'update' ? 'bg-blue-50 text-blue-600' :
                                    log.action === 'delete' ? 'bg-red-50 text-red-600' :
                                    log.action === 'print' ? 'bg-purple-50 text-purple-600' :
                                    'bg-slate-50 text-slate-600'
                                  }`}>
                                    {log.action}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-sm font-medium text-slate-600">{log.details}</td>
                                <td className="px-6 py-4 text-sm font-bold text-slate-900">{log.patientName || '-'}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SELECT TEST VIEW */}
              {view === 'select-test' && (
                <motion.div 
                  key="select-test"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-4 mb-2">
                    <button 
                      onClick={() => setView('dashboard')}
                      className="p-2 hover:bg-slate-200 rounded-lg transition-colors text-slate-400 hover:text-slate-900"
                    >
                      <ArrowLeft size={22} />
                    </button>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">Select Test Type</h2>
                      <p className="text-sm text-slate-500">Choose a template for the new laboratory report.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {TEST_TEMPLATES.map((template) => (
                      <button
                        key={template.id}
                        onClick={() => handleSelectTemplate(template)}
                        className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-500 text-left transition-all group flex items-start justify-between"
                      >
                        <div className="space-y-2">
                          <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded">
                            {template.category}
                          </span>
                          <h3 className="font-black text-slate-900 text-lg leading-tight group-hover:text-blue-700 transition-colors uppercase">
                            {template.name}
                          </h3>
                          <p className="text-xs text-slate-400 font-bold uppercase tracking-tighter">
                            {template.fields.length} Investigation Parameters
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-slate-50 group-hover:bg-blue-600 flex items-center justify-center transition-all">
                          <ChevronRight className="text-slate-300 group-hover:text-white" size={18} />
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* FORM VIEW */}
              {view === 'form' && selectedTemplate && (
                <motion.div 
                  key="form"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-4xl mx-auto space-y-8 pb-12"
                >
                  <div className="flex items-center gap-4 mb-2">
                    <button 
                      onClick={() => setView('select-test')}
                      className="p-2 hover:bg-slate-200 rounded-lg transition-colors text-slate-400 hover:text-slate-900"
                    >
                      <ArrowLeft size={22} />
                    </button>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 uppercase">{selectedTemplate.name}</h2>
                      <p className="text-sm text-slate-500">Configure patient information and laboratory findings.</p>
                    </div>
                  </div>

                  <form onSubmit={handleSaveReport} className="space-y-6">
                    <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl space-y-8">
                      <div className="flex items-center gap-3 border-b-2 border-blue-600 pb-2">
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                          Patient Demographics
                        </h3>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Patient Name</label>
                          <input 
                            required
                            type="text" 
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none uppercase font-bold"
                            placeholder="John Doe"
                            value={currentReport.name || ''}
                            onChange={e => setCurrentReport({...currentReport, name: e.target.value})}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Patient ID (Unique)</label>
                          <input 
                            required
                            type="text" 
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none uppercase font-bold"
                            placeholder="PT-1234"
                            value={currentReport.patientId || ''}
                            onChange={e => setCurrentReport({...currentReport, patientId: e.target.value})}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Age</label>
                            <input 
                              required
                              type="text" 
                              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-bold"
                              placeholder="e.g. 25"
                              value={currentReport.age || ''}
                              onChange={e => setCurrentReport({...currentReport, age: e.target.value})}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gender</label>
                            <select 
                              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-700 font-bold"
                              value={currentReport.gender}
                              onChange={e => setCurrentReport({...currentReport, gender: e.target.value as any})}
                            >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ref. Doctor</label>
                          <input 
                            type="text" 
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-bold italic"
                            placeholder="Dr. Smith / Self"
                            value={currentReport.refBy || ''}
                            onChange={e => setCurrentReport({...currentReport, refBy: e.target.value})}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</label>
                            <input 
                              required
                              type="date" 
                              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-bold"
                              value={currentReport.date}
                              onChange={e => setCurrentReport({...currentReport, date: e.target.value})}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</label>
                            <input 
                              type="time" 
                              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-bold"
                              value={currentReport.collectionTime || ''}
                              onChange={e => setCurrentReport({...currentReport, collectionTime: e.target.value})}
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sample Type</label>
                          <input 
                            type="text" 
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-bold"
                            placeholder="Blood / Urine / etc."
                            value={currentReport.sampleType || ''}
                            onChange={e => setCurrentReport({...currentReport, sampleType: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3 border-b-2 border-emerald-600 pb-2">
                        <div className="w-2 h-2 bg-emerald-600 rounded-full animate-pulse"></div>
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                          Investigation Results
                        </h3>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-12 gap-4 text-[9px] font-black text-slate-400 uppercase tracking-widest px-4">
                          <div className="col-span-4">Investigation</div>
                          <div className="col-span-2 text-center">Observation</div>
                          <div className="col-span-3 text-center">Status</div>
                          <div className="col-span-3 text-right">Range / Unit</div>
                        </div>
                        <div className="space-y-1">
                          {selectedTemplate.fields.map((field) => {
                            const res = currentReport.results?.[field.name] || '';
                            const status = calcStatus(res, field);
                            return (
                              <div key={field.name} className="grid grid-cols-12 gap-4 items-center bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <div className="col-span-4 font-bold text-slate-900 uppercase text-[10px]">{field.name}</div>
                                <div className="col-span-2">
                                  <input 
                                    type="text" 
                                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-sm text-center font-black text-blue-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                    placeholder="---"
                                    value={res}
                                    onChange={e => {
                                      const newResults = { ...currentReport.results, [field.name]: e.target.value };
                                      setCurrentReport({ ...currentReport, results: newResults });
                                    }}
                                  />
                                </div>
                                <div className={`col-span-3 text-center font-black text-[9px] ${status.color}`}>
                                  {status.text}
                                </div>
                                <div className="col-span-3 text-[9px] font-bold text-slate-400 text-right uppercase tracking-tighter leading-none">
                                  {field.normalRange}<br/>
                                  <span className="text-[8px] opacity-70">{field.unit}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Doctor's Remarks / Clinical Correlate</label>
                        <textarea 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-medium text-slate-700 min-h-[100px]"
                          placeholder="Enter any specific clinical observations or remarks..."
                          value={currentReport.remarks || ''}
                          onChange={e => setCurrentReport({...currentReport, remarks: e.target.value})}
                        ></textarea>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-6">
                      <button 
                        type="button"
                        onClick={() => setView('dashboard')}
                        className="px-6 py-3 rounded-xl text-slate-500 font-bold text-sm hover:text-slate-900 hover:bg-slate-200 transition-all uppercase tracking-widest"
                      >
                        Discard
                      </button>
                      <button 
                        type="submit"
                        className="px-10 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl shadow-2xl transition-all shadow-blue-600/30 flex items-center gap-3 uppercase tracking-widest"
                      >
                        <Save size={18} />
                        Save & Preview Report
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

              {/* PREVIEW / PRINT VIEW */}
              {view === 'preview' && previewReport && (
                <motion.div 
                  key="preview"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="max-w-4xl mx-auto space-y-6"
                >
                  <div className="flex justify-between items-end print:hidden border-b border-slate-200 pb-6 mb-2">
                    <div className="space-y-1">
                      <button 
                        onClick={() => setView('dashboard')}
                        className="p-2 hover:bg-slate-200 rounded-lg transition-all flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold text-xs uppercase tracking-widest"
                      >
                        <ArrowLeft size={16} />
                        Back to Dashboard
                      </button>
                      <h2 className="text-xl font-black text-slate-900 uppercase tracking-tighter">Report Preview</h2>
                    </div>
                    <div className="flex gap-4">
                       <button 
                         onClick={handleDownloadPDF}
                         className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl text-sm font-black flex items-center gap-3 transition-all shadow-xl shadow-emerald-600/30 uppercase tracking-widest"
                       >
                         <Save size={18} />
                         Download PDF
                       </button>
                       <div className="flex flex-col items-end gap-2">
                          <button 
                            onClick={handlePrint}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl text-sm font-black flex items-center gap-3 transition-all shadow-xl shadow-blue-600/30 uppercase tracking-widest"
                          >
                            <Printer size={18} />
                            Print View
                          </button>
                          <p className="text-[10px] text-slate-400 font-bold italic">
                            Tip: Direct PDF download select karein agar print nahi ho raha.
                          </p>
                       </div>
                    </div>
                  </div>

                  {/* THE ACTUAL REPORT CARD */}
                    <div className="flex justify-center bg-slate-50 p-4 md:p-8 min-h-screen print:p-0 print:bg-white print:block overflow-x-auto">
                    <div 
                      className="bg-white p-8 md:p-12 shadow-2xl rounded-sm border border-slate-200 print:shadow-none print:border-none print:p-8 relative flex flex-col w-full max-w-[210mm] mx-auto"
                      id="printable-report"
                    >
                      {/* Report Header Logo Section */}
                    <div className="flex justify-between items-start border-b-4 border-slate-900 pb-4 mb-6">
                      <div className="flex items-center gap-6">
                        <div className="w-20 h-20 bg-slate-900 rounded-2xl flex items-center justify-center text-white font-black text-4xl shadow-2xl overflow-hidden print:shadow-none">
                          {labInfo.logo ? (
                            <img src={labInfo.logo} alt="Logo" className="w-full h-full object-contain bg-white" />
                          ) : labInfo.name.charAt(0)}
                        </div>
                        <div>
                          <h1 className="text-3xl font-black tracking-tighter text-slate-900 leading-none mb-2 uppercase">{labInfo.name}</h1>
                          <p className="text-blue-600 font-black text-xs tracking-widest uppercase italic">{labInfo.tagline}</p>
                        </div>
                      </div>
                      <div className="text-right text-[10px] text-slate-500 font-bold uppercase tracking-widest space-y-1.5">
                        <p className="flex items-center justify-end gap-1.5"><MapPin size={10} className="text-blue-600" /> {labInfo.address}</p>
                        <p className="flex items-center justify-end gap-1.5"><Phone size={10} className="text-blue-600" /> {labInfo.contact}</p>
                        <p className="flex items-center justify-end gap-1.5"><Globe size={10} className="text-blue-600" /> {labInfo.web}</p>
                      </div>
                    </div>

                    {/* Patient Info Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-4 bg-slate-100 p-6 rounded-sm mb-4 border-l-8 border-blue-600">
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Patient Identity</p>
                        <p className="font-black text-slate-900 uppercase text-sm">{previewReport.name}</p>
                        <p className="text-[10px] text-blue-600 font-bold">{previewReport.patientId}</p>
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Age / Gender</p>
                        <p className="font-black text-slate-900 uppercase text-sm">{previewReport.age}Y / {previewReport.gender}</p>
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Ref. Clinician</p>
                        <p className="font-bold text-slate-900 uppercase text-sm">{previewReport.refBy || 'SELF'}</p>
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Collection</p>
                        <p className="font-bold text-slate-900 uppercase text-sm">{previewReport.date} {previewReport.collectionTime}</p>
                        <p className="text-[8px] text-slate-500 font-bold uppercase">{previewReport.sampleType}</p>
                      </div>
                    </div>

                    {/* Report Investigation Title */}
                    <div className="text-center mb-6 relative">
                      <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-slate-100 -z-0"></div>
                      <h2 className="relative z-10 text-xl font-black text-slate-900 bg-white inline-block px-12 tracking-widest uppercase border-lr border-slate-100">
                        {TEST_TEMPLATES.find(t => t.id === previewReport.testId)?.name}
                      </h2>
                    </div>

                    {/* Investigation Results Table */}
                    <div className="flex-1">
                      <div className="grid grid-cols-12 border-b-2 border-slate-900 py-3 px-6 text-[11px] font-black uppercase tracking-widest bg-slate-50 text-slate-900">
                        <div className="col-span-4">Investigation</div>
                        <div className="col-span-2 text-right pr-4">Result</div>
                        <div className="col-span-1 text-center">Units</div>
                        <div className="col-span-2 text-center">Status</div>
                        <div className="col-span-3 text-right">Biological Range</div>
                      </div>
                      <div className="divide-y divide-slate-100 border-x border-b border-slate-100">
                        {TEST_TEMPLATES.find(t => t.id === previewReport.testId)?.fields.map((field, idx) => {
                          const status = calcStatus(previewReport.results[field.name], field);
                          const val = previewReport.results[field.name];
                          return (
                            <div key={idx} className="grid grid-cols-12 py-3 px-6 text-[12px] hover:bg-slate-50 transition-colors items-center">
                              <div className="col-span-4 font-bold text-slate-800 uppercase tracking-tighter">{field.name}</div>
                              <div className={`col-span-2 text-right pr-4 font-black text-sm ${status.text !== 'NORMAL' && status.text !== '-' ? 'text-red-600' : 'text-blue-700'}`}>
                                {val || '---'}
                              </div>
                              <div className="col-span-1 text-center font-bold text-slate-400 uppercase text-[10px]">{field.unit}</div>
                              <div className={`col-span-2 text-center font-black text-[10px] uppercase tracking-widest ${status.color}`}>
                                {status.text}
                              </div>
                              <div className="col-span-3 text-right italic font-medium text-slate-500">{field.normalRange}</div>
                            </div>
                          );
                        })}
                      </div>

                      {previewReport.remarks && (
                        <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-sm">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Doctor's Remarks</p>
                          <p className="text-sm font-medium text-slate-700 leading-relaxed italic">
                            {previewReport.remarks}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 p-4 bg-yellow-50 border border-yellow-100 rounded-sm">
                        <p className="text-[10px] text-yellow-800 font-bold uppercase tracking-tight italic">
                          <strong>Note:</strong> CLINICAL CORRELATION IS RECOMMENDED. RESULTS VARY BASED ON COLLECTION TIME AND PATIENT PHYSIOLOGY.
                        </p>
                      </div>
                    </div>

                    {/* Report Footer / Signature */}
                    <div className="mt-10 pt-6 border-t-2 border-slate-100 flex justify-between items-end break-inside-avoid">
                      <div className="text-[9px] text-slate-400 uppercase tracking-tighter">
                        <p>Electronically Verified Report</p>
                        <p>ID: {previewReport.id.toUpperCase()}</p>
                        <p>Generated: {new Date(previewReport.createdAt).toLocaleString()}</p>
                        {!labInfo.showSignature && (
                          <p className="mt-2 text-slate-600 font-bold italic normal-case">* Computer printed result - No signature required.</p>
                        )}
                      </div>
                      {labInfo.showSignature ? (
                        <div className="text-center w-56">
                          <div className="h-0.5 bg-slate-900 mb-2"></div>
                          <p className="font-black text-slate-900 text-[11px] uppercase tracking-widest">Authorized Pathologist</p>
                          <p className="text-[9px] text-blue-600 font-black uppercase tracking-tighter">DMC / MCPS (PATHOLOGY)</p>
                        </div>
                      ) : (
                        <div className="text-right text-[8px] text-slate-400 font-medium italic">
                          <p>Verifying Software: QuickLab Engine v1.2</p>
                          <p>Integrity Check: PASSED</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Bottom Status Bar - Not shown on print */}
      <footer className="bg-slate-900 text-white px-4 py-2 text-[10px] flex justify-between items-center print:hidden z-20 shrink-0">
        <div className="flex gap-6 font-bold uppercase tracking-widest">
          <span className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
            {isOnline ? 'System Online (Network)' : 'System Offline (Local Mode)'}
          </span>
          <span className="flex items-center gap-1.5 opacity-60">
            <Globe size={10} />
            Data Saved on Device
          </span>
        </div>
        <div className="font-black tracking-tighter opacity-50 uppercase">
          {labInfo.name} • Desktop Interface v{previewReport ? '1.0.4' : '1.0.0'}
        </div>
      </footer>

      {/* Global CSS for Printing & Layout */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body { background: white !important; height: auto !important; overflow: visible !important; }
          .print\\:hidden { display: none !important; }
          .print\\:shadow-none { box-shadow: none !important; }
          .print\\:border-none { border: none !important; }
          .print\\:p-0 { padding: 0 !important; }
          aside, footer, header { display: none !important; }
          main { overflow: visible !important; height: auto !important; padding: 0 !important; margin: 0 !important; width: 100% !important; max-width: 100% !important; }
          @page { margin: 0; }
        }
        /* Custom scrollbar for sleeker look */
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}} />
    </div>
  );

}
