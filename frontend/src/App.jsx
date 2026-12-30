import { useState, useEffect } from "react";
import axios from "axios";
import { Upload, Sparkles, AlertCircle, Copy, Check, Clock, FileText, Briefcase, Award, CheckCircle2 } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function App() {
  const [latestResume, setLatestResume] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [company, setCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [latestResult, setLatestResult] = useState(null);
  const [applications, setApplications] = useState([]);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      const [resResume, resApps] = await Promise.all([
        axios.get(`${API_URL}/api/resumes/latest`),
        axios.get(`${API_URL}/api/applications`),
      ]);
      if (resResume.data?.filename) setLatestResume(resResume.data);
      setApplications(resApps.data || []);
      if (resApps.data?.length > 0 && !latestResult) {
        setLatestResult(resApps.data[0]);
      }
    } catch (err) {
      setError("Backend offline — make sure Uvicorn is running on port 8000.");
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await axios.post(`${API_URL}/api/resumes/upload`, formData);
      setLatestResume(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to upload PDF.");
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!company || !roleTitle || !jobDescription) return;
    setAnalyzing(true);
    setError("");
    try {
      const res = await axios.post(`${API_URL}/api/applications/analyze`, {
        company,
        role_title: roleTitle,
        job_description: jobDescription,
      });
      setLatestResult(res.data);
      setCompany("");
      setRoleTitle("");
      setJobDescription("");
      fetchData();
    } catch (err) {
      setError(err.response?.data?.detail || "Analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await axios.patch(`${API_URL}/api/applications/${id}/status`, { status: newStatus });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const copyBullet = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const isFollowUpDue = (dateStr, status) => {
    if (!dateStr || ["Offer", "Rejected"].includes(status)) return false;
    return new Date(dateStr) <= new Date();
  };

  const avgScore = applications.length
    ? Math.round(applications.reduce((acc, a) => acc + (a.match_score || 0), 0) / applications.length)
    : 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans">
      <header className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-500/20 border border-indigo-400/30 p-2.5 rounded-xl">
              <Sparkles className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight">JobPulse AI</h1>
                <span className="text-[11px] bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 font-medium px-2.5 py-0.5 rounded-full">
                  ATS & Career Copilot
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">AI Resume Scoring, Keyword Gap Detection & Pipeline Tracker</p>
            </div>
          </div>

          <label className="cursor-pointer inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-md shadow-indigo-950/50 transition">
            <Upload className="w-4 h-4" />
            {uploading ? "Uploading PDF..." : latestResume ? `Active CV: ${latestResume.filename}` : "Upload PDF Resume"}
            <input type="file" accept=".pdf" onChange={handleResumeUpload} className="hidden" />
          </label>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
            <div className="bg-indigo-50 text-indigo-600 p-3 rounded-xl">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Roles Analyzed</p>
              <p className="text-2xl font-bold text-slate-900">{applications.length}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
            <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Average ATS Match</p>
              <p className="text-2xl font-bold text-slate-900">{avgScore}%</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
            <div className="bg-amber-50 text-amber-600 p-3 rounded-xl">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Active Resume</p>
              <p className="text-sm font-semibold text-slate-900 truncate max-w-[180px]">
                {latestResume ? latestResume.filename : "Not uploaded yet"}
              </p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <form onSubmit={handleAnalyze} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Analyze Target Job Description
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Paste any job posting to score your CV and generate tailored bullets.</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name</label>
                <input
                  type="text"
                  placeholder="e.g., Delta Air Lines"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Job Title</label>
                <input
                  type="text"
                  placeholder="e.g., Associate SDE"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Job Description</label>
              <textarea
                rows={7}
                placeholder="Paste the complete job responsibilities and qualifications here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl text-sm shadow-md shadow-indigo-200 transition cursor-pointer"
            >
              {analyzing ? "Running AI ATS Evaluation..." : "Score Resume & Save to Pipeline"}
            </button>
          </form>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            {!latestResult ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-16">
                <div className="bg-slate-100 p-4 rounded-full mb-3">
                  <Sparkles className="w-8 h-8 text-indigo-400" />
                </div>
                <p className="text-base font-semibold text-slate-700">Ready to Analyze</p>
                <p className="text-xs max-w-xs mt-1 text-slate-500">
                  Upload your PDF resume in the top right, paste a job description on the left, and click Score.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                      {latestResult.company}
                    </span>
                    <h3 className="font-bold text-lg text-slate-900 leading-snug">{latestResult.role_title}</h3>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-16 h-16 rounded-full border-4 border-indigo-600 bg-white flex flex-col items-center justify-center shadow-sm">
                      <span className="text-lg font-extrabold text-indigo-700 leading-none">{latestResult.match_score}%</span>
                      <span className="text-[9px] font-semibold text-slate-400 uppercase mt-0.5">Match</span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Matched Skills & Keywords</p>
                  <div className="flex flex-wrap gap-1.5">
                    {latestResult.matched_keywords?.map((kw, i) => (
                      <span key={i} className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium text-xs px-2.5 py-1 rounded-full">
                        ✓ {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Missing / Gap Keywords</p>
                  <div className="flex flex-wrap gap-1.5">
                    {latestResult.missing_keywords?.map((kw, i) => (
                      <span key={i} className="bg-rose-50 text-rose-700 border border-rose-200 font-medium text-xs px-2.5 py-1 rounded-full">
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Tailored Resume Bullets (Click to Copy)</p>
                  <ul className="space-y-2">
                    {latestResult.rewritten_bullets?.map((bullet, i) => (
                      <li key={i} className="bg-indigo-50/40 hover:bg-indigo-50/80 p-3.5 rounded-xl text-xs text-slate-800 leading-relaxed flex items-start justify-between gap-3 border border-indigo-100 transition">
                        <span>{bullet}</span>
                        <button
                          onClick={() => copyBullet(bullet, i)}
                          className="text-slate-400 hover:text-indigo-600 shrink-0 p-1 rounded-md hover:bg-white transition cursor-pointer"
                          title="Copy bullet"
                        >
                          {copiedIdx === i ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <h2 className="font-bold text-slate-900">Application Pipeline ({applications.length})</h2>
            <span className="text-xs text-slate-500">Click any row to inspect its keywords & tailored bullets</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5">Company & Role</th>
                  <th className="px-6 py-3.5">ATS Score</th>
                  <th className="px-6 py-3.5">Follow-Up Date</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => setLatestResult(app)}
                    className={`hover:bg-indigo-50/40 cursor-pointer transition ${latestResult?.id === app.id ? "bg-indigo-50/30" : ""}`}
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{app.role_title}</div>
                      <div className="text-xs text-slate-500">{app.company}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                        {app.match_score}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      {isFollowUpDue(app.follow_up_date, app.status) ? (
                        <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full font-semibold">
                          <Clock className="w-3.5 h-3.5" /> Follow-up due
                        </span>
                      ) : (
                        <span className="text-slate-600 font-medium">
                          {app.follow_up_date ? new Date(app.follow_up_date).toLocaleDateString() : "-"}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Saved">Saved</option>
                        <option value="Applied">Applied</option>
                        <option value="Interview">Interview</option>
                        <option value="Offer">Offer</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {applications.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-slate-400 text-xs">
                      No applications yet. Upload your PDF resume above and analyze your first job description!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
