/**
 * SentinelAI - Frontend Security Dashboard & Cyber Forensic Engine
 * Single Page Application Controller & API Simulation layer.
 */

// ==========================================
// STATE MANAGEMENT & MOCK DATABASE
// ==========================================
const state = {
    currentPage: 'landing',
    theme: 'dark',
    scansExecuted: 1284,
    historyData: [
        { id: "SCN-9021", date: "2026-07-28 10:14", target: "ceo_voice_memo.mp3", type: "Audio", prediction: "SYNTHETIC / DEEPFAKE", confidence: "98.4%", risk: "HIGH", score: 9.4 },
        { id: "SCN-9020", date: "2026-07-28 09:42", target: "urgent_wire_transfer.eml", type: "Text", prediction: "PHISHING ATTACK", confidence: "96.8%", risk: "HIGH", score: 9.2 },
        { id: "SCN-9019", date: "2026-07-28 08:15", target: "customer_support_call.wav", type: "Audio", prediction: "ORGANIC HUMAN", confidence: "99.1%", risk: "LOW", score: 0.8 },
        { id: "SCN-9018", date: "2026-07-27 18:30", target: "internal_policy_update.txt", type: "Text", prediction: "CLEAN TEXT", confidence: "99.5%", risk: "LOW", score: 0.2 },
        { id: "SCN-9017", date: "2026-07-27 16:22", target: "voicemail_security_code.mp3", type: "Audio", prediction: "SYNTHETIC / DEEPFAKE", confidence: "94.2%", risk: "HIGH", score: 8.9 },
        { id: "SCN-9016", date: "2026-07-27 14:05", target: "account_verification_sms.txt", type: "Text", prediction: "SPAM / MALICIOUS", confidence: "89.0%", risk: "MEDIUM", score: 6.5 }
    ],
    selectedAudioFile: null,
    charts: {}
};

// ==========================================
// INITIALIZATION ON DOM LOADED
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initThemeToggle();
    initAudioPage();
    initTextPage();
    initHistoryTable();
    initDashboardCharts();
    initCounters();
});

// ==========================================
// NAVIGATION & SPA ROUTER
// ==========================================
function initNavigation() {
    const navLinks = document.querySelectorAll(".nav-link");

    navLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const pageTarget = link.getAttribute("data-page");
            navigateTo(pageTarget);
        });
    });
}

function navigateTo(pageId) {
    state.currentPage = pageId;

    // Update active nav link styling
    document.querySelectorAll(".nav-link").forEach(link => {
        if (link.getAttribute("data-page") === pageId) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    // Toggle active section visibility
    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    const targetSection = document.getElementById(`${pageId}-page`);
    if (targetSection) {
        targetSection.classList.add("active");
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Refresh charts if entering dashboard
    if (pageId === 'dashboard' && state.charts.lineChart) {
        setTimeout(() => {
            Object.values(state.charts).forEach(chart => chart.resize());
        }, 100);
    }
}

// ==========================================
// THEME ENGINE TOGGLE
// ==========================================
function initThemeToggle() {
    const themeBtn = document.getElementById("themeToggle");
    themeBtn.addEventListener("click", () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        document.body.setAttribute("data-theme", state.theme);
        themeBtn.innerHTML = state.theme === 'dark' ?
            '<i class="fa-solid fa-moon"></i>' :
            '<i class="fa-solid fa-sun"></i>';
        showToast(`Switched to ${state.theme.toUpperCase()} theme`, 'info');
    });
}

// ==========================================
// AUDIO INSPECTION ENGINE & DRAG/DROP
// ==========================================
function initAudioPage() {
    const dropZone = document.getElementById("audioDropZone");
    const fileInput = document.getElementById("audioFileInput");
    const previewCard = document.getElementById("audioFilePreview");
    const removeBtn = document.getElementById("removeAudioFile");
    const startScanBtn = document.getElementById("startAudioScanBtn");
    const micBtn = document.getElementById("micBtn");

    // Drag-and-drop triggers
    dropZone.addEventListener("click", () => fileInput.click());

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            dropZone.classList.add("dragover");
        });
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            dropZone.classList.remove("dragover");
        });
    });

    dropZone.addEventListener("drop", (e) => {
        const files = e.dataTransfer.files;
        if (files.length) handleAudioFileSelect(files[0]);
    });

    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length) handleAudioFileSelect(e.target.files[0]);
    });

    removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.selectedAudioFile = null;
        fileInput.value = "";
        previewCard.classList.add("hidden");
        dropZone.classList.remove("hidden");
        startScanBtn.disabled = true;
    });

    micBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        showToast("Mic recording interface initialized. Speak now...", "info");
        setTimeout(() => {
            handleAudioFileSelect(new File(["dummy_stream"], "live_microphone_recording.wav", { type: "audio/wav" }));
        }, 2000);
    });

    startScanBtn.addEventListener("click", executeAudioAnalysis);
}

function handleAudioFileSelect(file) {
    const validFormats = ['audio/wav', 'audio/mpeg', 'audio/mp3', 'audio/flac', 'audio/x-wav'];
    if (!validFormats.includes(file.type) && !file.name.endsWith('.flac')) {
        showToast("Invalid file format! Please upload WAV, MP3, or FLAC.", "error");
        return;
    }

    state.selectedAudioFile = file;
    document.getElementById("previewFileName").textContent = file.name;
    document.getElementById("previewFileSize").textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

    document.getElementById("audioDropZone").classList.add("hidden");
    document.getElementById("audioFilePreview").classList.remove("hidden");
    document.getElementById("startAudioScanBtn").disabled = false;
    showToast("Audio payload attached successfully.", "success");
}

function executeAudioAnalysis() {
    const loadingState = document.getElementById("audioLoadingState");
    const emptyState = document.getElementById("audioEmptyState");
    const resultCard = document.getElementById("audioResultCard");
    const progressBar = document.getElementById("loadingProgressBar");
    const loadingText = document.getElementById("loadingStepText");

    emptyState.classList.add("hidden");
    resultCard.classList.add("hidden");
    loadingState.classList.remove("hidden");

    // Multi-stage sequential loading simulation
    const steps = [
        { text: "Uploading Audio Specimen Payload...", progress: 20 },
        { text: "Extracting Mel-Frequency Cepstral Coefficients (MFCC)...", progress: 50 },
        { text: "Running AcousticFormer Deep Neural Inspector...", progress: 80 },
        { text: "Synthesizing Forensic Phase Spectrum Report...", progress: 100 }
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
        if (currentStep < steps.length) {
            loadingText.textContent = steps[currentStep].text;
            progressBar.style.width = `${steps[currentStep].progress}%`;
            currentStep++;
        } else {
            clearInterval(interval);
            loadingState.classList.add("hidden");
            renderAudioResults();
            showToast("Forensic Audio Analysis Complete!", "success");
        }
    }, 700);
}

function renderAudioResults() {
    const resultCard = document.getElementById("audioResultCard");
    resultCard.classList.remove("hidden");

    // Dynamic Mock Result Generator
    const isSynthetic = Math.random() > 0.3; // 70% chance of threat for demo
    const probScore = isSynthetic ? (85 + Math.random() * 13).toFixed(1) : (2 + Math.random() * 10).toFixed(1);
    const humanScore = (100 - probScore).toFixed(1);

    document.getElementById("audioResultPrediction").textContent = isSynthetic ? "SYNTHETIC / DEEPFAKE" : "ORGANIC HUMAN VOICE";
    document.getElementById("audioResultPrediction").className = `value-badge ${isSynthetic ? 'danger' : 'bg-success'}`;

    document.getElementById("audioResultRiskLevel").textContent = isSynthetic ? "CRITICAL" : "LOW";
    document.getElementById("audioResultRiskLevel").className = `value-badge ${isSynthetic ? 'danger' : 'bg-success'}`;

    document.getElementById("gaugeScoreText").textContent = `${probScore}%`;
    document.getElementById("gaugeFill").style.transform = `rotate(${probScore / 100 * 0.5}turn)`;

    document.getElementById("aiProbPercent").textContent = `${probScore}%`;
    document.getElementById("aiProbBar").style.width = `${probScore}%`;
    document.getElementById("humanProbPercent").textContent = `${humanScore}%`;
    document.getElementById("humanProbBar").style.width = `${humanScore}%`;

    // Generate Animated Audio Waveform Telemetry Visualizer
    const visualizer = document.getElementById("waveformVisualizer");
    visualizer.innerHTML = "";
    for (let i = 0; i < 45; i++) {
        const bar = document.createElement("div");
        bar.className = "wave-bar";
        const height = Math.floor(Math.random() * 85) + 15;
        bar.style.height = `${height}%`;
        if (isSynthetic && i > 18 && i < 30) {
            bar.classList.add("anomaly"); // Highlight synthetic phase anomalies
        }
        visualizer.appendChild(bar);
    }

    // Log to global state history
    state.historyData.unshift({
        id: `SCN-${Math.floor(1000 + Math.random() * 9000)}`,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        target: state.selectedAudioFile ? state.selectedAudioFile.name : "uploaded_specimen.wav",
        type: "Audio",
        prediction: isSynthetic ? "SYNTHETIC / DEEPFAKE" : "ORGANIC HUMAN",
        confidence: `${probScore}%`,
        risk: isSynthetic ? "HIGH" : "LOW",
        score: (probScore / 10).toFixed(1)
    });
    renderHistoryTable();
}

// ==========================================
// TEXT NLP THREAT INSPECTION ENGINE
// ==========================================
function initTextPage() {
    const textInput = document.getElementById("textPayloadInput");
    const charCount = document.getElementById("charCount");
    const pasteBtn = document.getElementById("pasteBtn");
    const clearBtn = document.getElementById("clearTextBtn");
    const sampleBtn = document.getElementById("sampleTextBtn");
    const scanBtn = document.getElementById("startTextScanBtn");

    textInput.addEventListener("input", () => {
        charCount.textContent = textInput.value.length;
    });

    clearBtn.addEventListener("click", () => {
        textInput.value = "";
        charCount.textContent = "0";
    });

    pasteBtn.addEventListener("click", async () => {
        try {
            const text = await navigator.clipboard.readText();
            textInput.value = text;
            charCount.textContent = text.length;
            showToast("Clipboard text pasted.", "info");
        } catch (err) {
            showToast("Unable to access clipboard automatically.", "error");
        }
    });

    sampleBtn.addEventListener("click", () => {
        const samplePhish = "URGENT SECURITY ALERT: Your SentinelAI executive account password expires in 2 hours due to unauthorized login attempts from IP 192.168.1.45. Click here immediately to verify credentials and prevent termination: http://verify-sentinel-login.com/auth";
        textInput.value = samplePhish;
        charCount.textContent = samplePhish.length;
        showToast("Phishing sample payload loaded.", "info");
    });

    scanBtn.addEventListener("click", executeTextAnalysis);
}

function executeTextAnalysis() {
    const textVal = document.getElementById("textPayloadInput").value.trim();
    if (!textVal) {
        showToast("Please enter or paste text to analyze!", "error");
        return;
    }

    const loadingState = document.getElementById("textLoadingState");
    const emptyState = document.getElementById("textEmptyState");
    const resultCard = document.getElementById("textResultCard");
    const progressBar = document.getElementById("textProgressBar");
    const loadingText = document.getElementById("textLoadingStepText");

    emptyState.classList.add("hidden");
    resultCard.classList.add("hidden");
    loadingState.classList.remove("hidden");

    const steps = [
        { text: "Tokenizing Text Payload...", progress: 25 },
        { text: "Analyzing Semantic Intent & Urgency Vectors...", progress: 60 },
        { text: "Checking Threat Database & Domain Reputation...", progress: 90 },
        { text: "Finalizing Threat Categorization...", progress: 100 }
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
        if (currentStep < steps.length) {
            loadingText.textContent = steps[currentStep].text;
            progressBar.style.width = `${steps[currentStep].progress}%`;
            currentStep++;
        } else {
            clearInterval(interval);
            loadingState.classList.add("hidden");
            fetch("http://127.0.0.1:5000/analyze-text", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    text: textVal
                })
            })
                .then(response => response.json())
                .then(result => {

                    console.log("Analysis finished");
                    console.log("Current page:", state.currentPage);

                    loadingState.classList.add("hidden");
                    resultCard.classList.remove("hidden");

                    document.getElementById("highlightedTextOutput").innerHTML = `
        <h3>${result.prediction}</h3>
        <p><strong>Confidence:</strong> ${result.confidence}%</p>
        <p><strong>Risk:</strong> ${result.risk}</p>
        <p>${result.reason}</p>
    `;
                    document.getElementById("textRiskBadge").innerText = result.prediction;

                    document.getElementById("textConfidenceScore").innerText =
                        result.confidence + "%";

                    document.getElementById("textCategory").innerText =
                        result.prediction;

                    document.getElementById("textRiskIndex").innerText =
                        result.risk;

                    document.getElementById("textProbValue").innerText =
                        result.confidence + "%";

                    document.getElementById("textProbBar").style.width =
                        result.confidence + "%";

                    document.getElementById("textThreatExplanations").innerHTML =
                        "<li>" + result.reason + "</li>";

                    showToast("AI Analysis Complete!", "success");
                })
                .catch(error => {
                    console.error(error);
                    showToast("Backend connection failed!", "error");
                });
        }
    }, 600);
}

function renderTextResults(originalText) {
    const resultCard = document.getElementById("textResultCard");
    resultCard.classList.remove("hidden");

    // Dynamic word highlighting parser
    const threatKeywords = ["URGENT", "expires", "unauthorized", "immediately", "verify credentials", "termination", "http://verify-sentinel-login.com/auth"];
    let highlightedText = originalText;

    threatKeywords.forEach(word => {
        const regex = new RegExp(`(${word})`, 'gi');
        highlightedText = highlightedText.replace(regex, `<span class="highlight-danger">$1</span>`);
    });

    document.getElementById("highlightedTextOutput").innerHTML = highlightedText;

    // Log scan event
    state.historyData.unshift({
        id: `SCN-${Math.floor(1000 + Math.random() * 9000)}`,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        target: originalText.substring(0, 24) + "...",
        type: "Text",
        prediction: "PHISHING ATTACK",
        confidence: "96.8%",
        risk: "HIGH",
        score: 9.2
    });
    renderHistoryTable();
}

// ==========================================
// HISTORY TABLE LOGS & FILTERING
// ==========================================
function initHistoryTable() {
    renderHistoryTable();

    document.getElementById("logSearchInput").addEventListener("input", renderHistoryTable);
    document.getElementById("typeFilter").addEventListener("change", renderHistoryTable);
    document.getElementById("riskFilter").addEventListener("change", renderHistoryTable);

    document.getElementById("exportLogsBtn").addEventListener("click", () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.historyData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `SentinelAI_Audit_Logs_${Date.now()}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast("Audit logs exported to JSON.", "success");
    });
}

function renderHistoryTable() {
    const tbody = document.getElementById("historyTableBody");
    const searchQuery = document.getElementById("logSearchInput").value.toLowerCase();
    const typeFilter = document.getElementById("typeFilter").value;
    const riskFilter = document.getElementById("riskFilter").value;

    tbody.innerHTML = "";

    const filtered = state.historyData.filter(item => {
        const matchesSearch = item.target.toLowerCase().includes(searchQuery) || item.prediction.toLowerCase().includes(searchQuery);
        const matchesType = typeFilter === "ALL" || item.type === typeFilter;
        const matchesRisk = riskFilter === "ALL" || (riskFilter === "HIGH" && item.risk === "HIGH") || (riskFilter === "LOW" && item.risk === "LOW");
        return matchesSearch && matchesType && matchesRisk;
    });

    filtered.forEach(item => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><code>${item.date}</code></td>
            <td><strong>${item.target}</strong></td>
            <td><span class="badge-status">${item.type}</span></td>
            <td><span class="value-badge ${item.risk === 'HIGH' ? 'danger' : 'bg-success'}">${item.prediction}</span></td>
            <td><strong>${item.confidence}</strong></td>
            <td><strong class="${item.risk === 'HIGH' ? 'text-danger' : 'text-success'}">${item.score} / 10</strong></td>
            <td><button class="btn-icon" onclick="deleteLog('${item.id}')"><i class="fa-solid fa-trash"></i></button></td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById("paginationInfo").textContent = `Showing ${filtered.length} of ${state.historyData.length} records`;
}

function deleteLog(id) {
    state.historyData = state.historyData.filter(item => item.id !== id);
    renderHistoryTable();
    showToast(`Audit log ${id} removed.`, "info");
}

// ==========================================
// DASHBOARD CHART.JS TELEMETRY ENGINE
// ==========================================
function initDashboardCharts() {
    // Chart 1: Line Chart (Daily Scans)
    const ctxLine = document.getElementById('lineChartDailyScans').getContext('2d');
    state.charts.lineChart = new Chart(ctxLine, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [
                {
                    label: 'Audio Scans',
                    data: [120, 190, 170, 220, 300, 250, 280],
                    borderColor: '#00E5FF',
                    backgroundColor: 'rgba(0, 229, 255, 0.1)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Text Scans',
                    data: [80, 140, 210, 180, 240, 190, 210],
                    borderColor: '#7C4DFF',
                    backgroundColor: 'rgba(124, 77, 255, 0.1)',
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#B0BEC5' } } },
            scales: {
                x: { ticks: { color: '#64748B' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                y: { ticks: { color: '#64748B' }, grid: { color: 'rgba(255,255,255,0.05)' } }
            }
        }
    });

    // Chart 2: Pie Chart (Threat Ratio)
    const ctxPie = document.getElementById('pieChartThreats').getContext('2d');
    state.charts.pieChart = new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: ['Clean Specimen', 'Synthetic Deepfakes', 'Phishing & Spam'],
            datasets: [{
                data: [71, 18, 11],
                backgroundColor: ['#4CAF50', '#FF5252', '#FFC107'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { color: '#B0BEC5' } } }
        }
    });

    // Chart 3: Bar Chart (Threat Categories)
    const ctxBar = document.getElementById('barChartCategories').getContext('2d');
    state.charts.barChart = new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: ['Voice Clone', 'Credential Phish', 'BEC Wire Fraud', 'SMS Spoof', 'Acoustic Phase Noise'],
            datasets: [{
                label: 'Interceptions',
                data: [142, 98, 64, 45, 23],
                backgroundColor: '#00E5FF',
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: '#64748B' }, grid: { display: false } },
                y: { ticks: { color: '#64748B' }, grid: { color: 'rgba(255,255,255,0.05)' } }
            }
        }
    });

    renderRecentActivity();
}

function renderRecentActivity() {
    const container = document.getElementById("recentActivityTimeline");
    const activities = [
        { time: "2 mins ago", title: "Synthetic Audio Intercepted", desc: "AcousticFormer detected 98.4% clone in ceo_voice.mp3", type: "danger" },
        { time: "14 mins ago", title: "Phishing Text Payload Blocked", desc: "Credential harvesting URL flagged in email body", type: "warning" },
        { time: "1 hour ago", title: "Model Telemetry Sync", desc: "Acoustic neural weights updated to v3.8", type: "success" }
    ];

    container.innerHTML = activities.map(act => `
        <div class="timeline-item">
            <div class="timeline-badge bg-${act.type}"></div>
            <div class="timeline-content">
                <strong>${act.title}</strong>
                <p>${act.desc}</p>
                <small>${act.time}</small>
            </div>
        </div>
    `).join('');
}

// ==========================================
// UTILITY & TOAST NOTIFICATION ENGINE
// ==========================================
function showToast(message, type = 'info') {
    const toastContainer = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;

    const icon = type === 'error' ? 'fa-circle-xmark text-danger' :
        type === 'success' ? 'fa-circle-check text-success' : 'fa-circle-info text-accent';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function initCounters() {
    const counters = document.querySelectorAll(".metric-number");
    counters.forEach(counter => {
        const target = +counter.getAttribute("data-target");
        const countUp = () => {
            const current = +counter.innerText;
            const increment = target / 50;
            if (current < target) {
                counter.innerText = Math.ceil(current + increment);
                setTimeout(countUp, 30);
            } else {
                counter.innerText = target.toLocaleString();
            }
        };
        countUp();
    });
}