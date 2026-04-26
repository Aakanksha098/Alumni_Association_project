import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Chart from 'chart.js/auto';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { 
  LayoutDashboard, Users, Calendar, BarChart3, 
  LogOut, Cpu, FileDown, TrendingUp, DollarSign, Building2, RefreshCw
} from 'lucide-react';

function AdminAnalytics() {
    const navigate = useNavigate();
    const chartRefs = useRef({});
    const chartContainers = useRef({});
    
    // State for Metrics
    const [stats, setStats] = useState({
        totalAlumni: 0,
        placementRate: 0,
        avgSalary: 0,
       
        employedCount: 0,
        activeEvents: 0
    });

    const [yearlyPlacements, setYearlyPlacements] = useState([]);
    const [departmentDistribution, setDepartmentDistribution] = useState([]);
    const [aiInsights, setAiInsights] = useState("Click 'Analyze' to scan current database trends and receive strategic engagement recommendations.");
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // 1. Load All Analytics Data
    const loadAnalytics = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch("http://localhost:5000/api/auth/adminstats", {
                headers: { 'auth-token': token }
            });
            const data = await response.json();
            
            if (response.ok) {
                // Calculate placement percentage
                const placementPercentage = data.totalAlumni > 0 
                    ? parseFloat(((data.employedCount / data.totalAlumni) * 100).toFixed(1))
                    : 0;

                setStats({
                    totalAlumni: data.totalAlumni || 0,
                    placementRate: placementPercentage,
                    avgSalary: data.averageSalary || 0,
                   
                    employedCount: data.employedCount || 0,
                    activeEvents: data.activeEvents || 0
                });

                // Set yearly placements data
                if (data.yearlyPlacements && data.yearlyPlacements.length > 0) {
                    setYearlyPlacements(data.yearlyPlacements);
                }

                // Set department distribution
                if (data.departmentDistribution && data.departmentDistribution.length > 0) {
                    setDepartmentDistribution(data.departmentDistribution);
                }
            }
            initializeCharts(data.yearlyPlacements || [], data.departmentDistribution || []);
        } catch (error) {
            console.error('Error loading analytics:', error);
        }
    };

    // 2. Initialize Charts with Real Data
    const initializeCharts = (placements, departments) => {
        const destroyChart = (id) => { if (chartRefs.current[id]) chartRefs.current[id].destroy(); };

        // Placement Trends Bar Chart (using yearly placements data)
        destroyChart('placement');
        const ctxPlacement = document.getElementById('placementChart');
        if (ctxPlacement && placements.length > 0) {
            const labels = placements.map(p => `Year ${p._id}`);
            const data = placements.map(p => p.placementPercentage);
            
            chartRefs.current.placement = new Chart(ctxPlacement, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Placement Rate (%)',
                        data: data,
                        backgroundColor: '#f59e0b',
                        borderColor: '#d97706',
                        borderWidth: 2,
                        borderRadius: 8,
                        tension: 0.4
                    }]
                },
                options: {
                    maintainAspectRatio: false,
                    responsive: true,
                    plugins: {
                        legend: { display: true, position: 'top' },
                        title: { display: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            max: 100,
                            ticks: {
                                callback: function(value) {
                                    return value + '%';
                                }
                            }
                        }
                    }
                }
            });
        }

        // Department Distribution Bar Chart
        destroyChart('dept');
        const ctxDept = document.getElementById('departmentChart');
        if (ctxDept && departments.length > 0) {
            const deptLabels = departments.map(d => d._id || 'Unknown');
            const deptData = departments.map(d => d.count);
            const colors = ['#d97706', '#f59e0b', '#fbbf24', '#fef3c7', '#dbeafe', '#93c5fd'];
            
            chartRefs.current.dept = new Chart(ctxDept, {
                type: 'bar',
                data: {
                    labels: deptLabels,
                    datasets: [{
                        label: 'Alumni Count',
                        data: deptData,
                        backgroundColor: colors.slice(0, deptLabels.length),
                        borderColor: '#d97706',
                        borderWidth: 1,
                        borderRadius: 8
                    }]
                },
                options: {
                    maintainAspectRatio: false,
                    responsive: true,
                    plugins: {
                        legend: { display: true, position: 'top' }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            });
        }
    };

    useEffect(() => {
        loadAnalytics();
        return () => {
            Object.values(chartRefs.current).forEach(chart => chart && chart.destroy());
        };
    }, []);

    // 3. AI Insight Generation - Dynamic suggestions based on placement data
    const generateAIInsights = () => {
        setIsAnalyzing(true);
        setAiInsights("AI is scanning alumni records and career patterns...");
        
        setTimeout(() => {
            const suggestions = generateSuggestions(stats, yearlyPlacements);
            const insight = `Overall Placement Rate: ${stats.placementRate}%\n\n${suggestions}`;
            setAiInsights(insight);
            setIsAnalyzing(false);
        }, 2000);
    };

    const generateSuggestions = (currentStats, placements) => {
        let suggestions = [];
        const placementRate = currentStats.placementRate;

        // Dynamic suggestions based on placement rate
        if (placementRate < 50) {
            suggestions.push("🎯 Conduct Intensive Placement Preparation Seminars - Organize workshops for skill development");
            suggestions.push("🤝 Strengthen Industry Partnerships - Reach out to major employers for campus recruitment");
        } else if (placementRate < 75) {
            suggestions.push("📚 Organize Industry Workshops - Host technical workshops from leading tech companies");
            suggestions.push("💼 Improve Internship Opportunities - Establish more internship partnerships");
        } else if (placementRate < 90) {
            suggestions.push("🚀 Enhance Advanced Skill Programs - Offer specialized training in emerging technologies");
            suggestions.push("🌐 Expand Alumni Network Engagement - Leverage alumni for mentorship programs");
        } else {
            suggestions.push("🏆 Maintain Excellence - Continue current practices and expand to other departments");
            suggestions.push("📈 Explore Higher Salary Negotiations - Work with partners for competitive packages");
        }

        // Check department-wise performance
        if (placements.length > 0) {
            const latestYear = placements[placements.length - 1];
            if (latestYear && latestYear.placementPercentage < 60) {
                suggestions.push("🎓 Tailor Department-Specific Programs - Focus on underperforming departments");
            }
        }

        return suggestions.join('\n');
    };

    // 4. Enhanced PDF Export with Charts
    const exportReport = async () => {
        try {
            const doc = new jsPDF('p', 'mm', 'a4');
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            let yPosition = 20;

            // Title
            doc.setFontSize(24);
            doc.setTextColor(31, 41, 55);
            doc.text("Alumni Analytics Report 2026", pageWidth / 2, yPosition, { align: 'center' });
            yPosition += 15;

            // Add date
            doc.setFontSize(10);
            doc.setTextColor(107, 114, 128);
            doc.text(`Generated on: ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
            yPosition += 15;

            // Key Metrics Section
            doc.setFontSize(14);
            doc.setTextColor(31, 41, 55);
            doc.text("Key Metrics", 20, yPosition);
            yPosition += 12;

            const metricsData = [
                ['Metric', 'Value'],
                ['Total Alumni', stats.totalAlumni.toString()],
                ['Employed Alumni', stats.employedCount.toString()],
                ['Overall Placement Rate', `${stats.placementRate}%`],
                ['Average Salary', stats.avgSalary > 0 ? `${stats.avgSalary} Lakhs` : 'N/A'],
                ['Active Events', stats.activeEvents.toString()]
            ];

            doc.autoTable({
                startY: yPosition,
                head: [metricsData[0]],
                body: metricsData.slice(1),
                theme: 'grid',
                headStyles: { fillColor: [245, 158, 11], textColor: [255, 255, 255], fontStyle: 'bold' },
                bodyStyles: { textColor: [50, 50, 50] },
                alternateRowStyles: { fillColor: [255, 251, 235] },
                columnStyles: { 0: { cellWidth: 100 }, 1: { cellWidth: 60, halign: 'right' } },
                margin: { left: 20, right: 20 }
            });

            yPosition = doc.lastAutoTable.finalY + 20;

            // Add charts as images
            const chartElements = [
                { id: 'placementChart', title: 'Placement Trends' },
                { id: 'departmentChart', title: 'Department Distribution' }
            ];

            for (const chart of chartElements) {
                const element = document.getElementById(chart.id);
                if (element) {
                    // Check if we need a new page
                    if (yPosition + 100 > pageHeight - 20) {
                        doc.addPage();
                        yPosition = 20;
                    }

                    try {
                        const canvas = await html2canvas(element, { backgroundColor: '#ffffff', scale: 2 });
                        const imgData = canvas.toDataURL('image/png');
                        const imgWidth = pageWidth - 40;
                        const imgHeight = (canvas.height / canvas.width) * imgWidth;

                        doc.setFontSize(12);
                        doc.setTextColor(31, 41, 55);
                        doc.text(chart.title, 20, yPosition);
                        yPosition += 8;

                        doc.addImage(imgData, 'PNG', 20, yPosition, imgWidth, Math.min(imgHeight, 60));
                        yPosition += Math.min(imgHeight, 60) + 15;
                    } catch (error) {
                        console.error(`Error capturing ${chart.id}:`, error);
                    }
                }
            }

            // Add AI Insights
            if (yPosition + 30 > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }

            doc.setFontSize(12);
            doc.setTextColor(31, 41, 55);
            doc.text("AI-Powered Insights & Recommendations", 20, yPosition);
            yPosition += 10;

            doc.setFontSize(10);
            doc.setTextColor(80, 80, 80);
            const insights = aiInsights.split('\n');
            insights.forEach((line) => {
                if (yPosition > pageHeight - 20) {
                    doc.addPage();
                    yPosition = 20;
                }
                if (line.trim()) {
                    doc.text(line, 20, yPosition, { maxWidth: pageWidth - 40 });
                    yPosition += 8;
                }
            });

            // Save PDF
            doc.save("Alumni_Analytics_Report.pdf");
        } catch (error) {
            console.error('Error exporting PDF:', error);
            alert('Error generating PDF. Please try again.');
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate("/");
        window.location.reload();
    };

    return (
        <div className="flex min-h-screen bg-[#f8fafc] font-sans text-left">
            {/* SIDEBAR */}
            <aside className="w-64 bg-[#1e293b] text-white flex flex-col fixed h-full z-20">
                <div className="p-6 border-b border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-amber-600 rounded-lg flex items-center justify-center font-bold shadow-lg">A</div>
                        <span className="font-bold text-sm tracking-tight">ADMIN <br/><small className="text-[10px] text-slate-400 uppercase">Panel Control</small></span>
                    </div>
                </div>
                <nav className="flex-1 p-4 space-y-2 mt-4">
                    <Link to="/adminDashboard" className="flex items-center gap-3 w-full p-3 text-slate-400 hover:bg-slate-800 rounded-xl transition-all no-underline">
                        <LayoutDashboard size={18} /> <span className="text-sm">Dashboard</span>
                    </Link>
                    <Link to="/adminAlumni" className="flex items-center gap-3 w-full p-3 text-slate-400 hover:bg-slate-800 rounded-xl transition-all no-underline">
                        <Users size={18} /> <span className="text-sm">Manage Alumni</span>
                    </Link>
                    <Link to="/adminEvents" className="flex items-center gap-3 w-full p-3 text-slate-400 hover:bg-slate-800 rounded-xl transition-all no-underline">
                        <Calendar size={18} /> <span className="text-sm">Manage Events</span>
                    </Link>
                    <Link to="/adminAnalytics" className="flex items-center gap-3 w-full p-3 bg-amber-600/10 text-amber-500 rounded-xl border border-amber-600/20 no-underline">
                        <BarChart3 size={18} /> <span className="text-sm font-semibold">Analytics</span>
                    </Link>
                </nav>
                <div className="p-4 border-t border-slate-700">
                    <button onClick={handleLogout} className="flex items-center gap-3 w-full p-3 text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all bg-transparent border-0 cursor-pointer text-left font-bold">
                        <LogOut size={18} /> Logout
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="flex-1 ml-64 p-8">
                <header className="mb-8">
                    <h2 className="text-2xl font-bold text-slate-900 mb-1 text-left">Analytics Dashboard</h2>
                    <p className="text-sm text-slate-500 text-left">Real-time data visualization of institutional growth.</p>
                </header>

                {/* METRIC CARDS */}
                <div className="grid grid-cols-4 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Users size={20}/></div>
                            <span className="text-xs font-bold text-slate-400 uppercase">Total Alumni</span>
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800">{stats.totalAlumni}</h3>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><TrendingUp size={20}/></div>
                            <span className="text-xs font-bold text-slate-400 uppercase">Placement</span>
                        </div>
                        <h3 className="text-2xl font-bold text-amber-600">{stats.placementRate}%</h3>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 bg-green-50 text-green-600 rounded-lg"><DollarSign size={20}/></div>
                            <span className="text-xs font-bold text-slate-400 uppercase">Avg Salary</span>
                        </div>
                        <h3 className="text-2xl font-bold text-green-600">{stats.avgSalary > 0 ? `${stats.avgSalary}L` : 'N/A'}</h3>
                    </div> 
                </div>

                {/* CHARTS SECTION */}
                <div className="grid grid-cols-2 gap-8 mb-8">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <h5 className="font-bold text-slate-800 mb-6 flex items-center gap-2 text-left">
                            <TrendingUp size={18} className="text-amber-600"/> Placement Trends
                        </h5>
                        <div className="h-[300px]" ref={el => chartContainers.current.placement = el}>
                            <canvas id="placementChart"></canvas>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-left">
                        <h5 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                            <Users size={18} className="text-amber-600"/> Dept Distribution
                        </h5>
                        <div className="h-[300px]" ref={el => chartContainers.current.dept = el}>
                            <canvas id="departmentChart"></canvas>
                        </div>
                    </div>
                </div>

                {/* AI INSIGHT BOX */}
                <div className="bg-white p-8 rounded-[2rem] shadow-sm border-l-8 border-amber-600 border-t border-r border-b border-slate-100">
                    <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center shadow-inner">
                                <Cpu size={24} className={isAnalyzing ? "animate-spin" : ""} />
                            </div>
                            <div className="text-left">
                                <h4 className="font-bold text-slate-900 mb-0">AI-Powered Insights</h4>
                                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Advanced Analysis</p>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button 
                                onClick={generateAIInsights}
                                disabled={isAnalyzing}
                                className="flex items-center gap-2 px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-sm transition-all border-0 cursor-pointer disabled:opacity-50"
                            >
                                <RefreshCw size={16} className={isAnalyzing ? "animate-spin" : ""} />
                                {isAnalyzing ? "Analyzing..." : "Analyze"}
                            </button>
                            <button 
                                onClick={exportReport}
                                className="flex items-center gap-2 px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-amber-600/20 border-0 cursor-pointer"
                            >
                                <FileDown size={16} /> Export PDF
                            </button>
                        </div>
                    </div>
                    <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 italic text-slate-600 text-left leading-relaxed whitespace-pre-wrap">
                        "{aiInsights}"
                    </div>
                </div>
            </main>
        </div>
    );
}

export default AdminAnalytics;
