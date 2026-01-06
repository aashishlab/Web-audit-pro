document.addEventListener("DOMContentLoaded", () => {
  const browserAPI = typeof browser !== "undefined" ? browser : chrome;

  browserAPI.storage.local.get(["latestAudit", "auditHistory"], (result) => {
    if (!result.latestAudit) {
      showNoDataMessage();
      return;
    }

    // Validate data structure
    if (!isValidAuditData(result.latestAudit)) {
      showErrorMessage("Invalid audit data format");
      return;
    }

    const { audit, timestamp, scores, url } = result.latestAudit;
    const history = result.auditHistory || [];

    /* ---------------- SITE INFO ---------------- */
    updateText("siteTitle", sanitizeText(audit.title || "No Title Found"));
    
    /* ---------------- SCORE ---------------- */
    const overallScore = scores?.overall || calculateScore(audit);
    updateText("siteHealthScore", validateNumber(overallScore, 0, 100));
    updateScoreRing(overallScore);

    /* ---------------- TIMESTAMPS ---------------- */
    updateText("lastAuditTime", timeAgo(timestamp));

    /* ---------------- PAGES OVERVIEW ---------------- */
    const totalIssues = calculateTotalIssues(audit);
    const warnings = calculateWarnings(audit);
    const errors = calculateErrors(audit);
    
    updateText("totalPages", 1);
    updateText("crawledPages", 1);
    updateText("warningsCount", validateNumber(warnings));
    updateText("errorsCount", validateNumber(errors));
    updateText("totalIssuesCount", validateNumber(totalIssues));

    /* ---------------- STATUS BREAKDOWN ---------------- */
    const statusBreakdown = calculateStatusBreakdown(audit, overallScore);
    updateStatusBreakdown(statusBreakdown);

    /* ---------------- SECURITY & PERFORMANCE ---------------- */
    updateSecurityPerformance(audit);

    /* ---------------- PAGES TABLE ---------------- */
    updatePagesTable(audit, url, timestamp);

    /* ---------------- PERFORMANCE GRAPH ---------------- */
    updatePerformanceGraph(history);

    /* ---------------- ADD EVENT LISTENERS ---------------- */
    setupEventListeners();
  });
});

/* ================= VALIDATION FUNCTIONS ================= */

function isValidAuditData(data) {
  return data && 
         typeof data === 'object' && 
         data.audit && 
         typeof data.audit === 'object' &&
         typeof data.timestamp === 'number';
}

function validateNumber(value, min = 0, max = Infinity) {
  const num = Number(value);
  if (isNaN(num)) return 0;
  return Math.max(min, Math.min(max, num));
}

function sanitizeText(text, maxLength = 500) {
  if (!text) return "";
  return String(text)
    .substring(0, maxLength)
    .replace(/[<>]/g, ''); // Remove potential HTML tags
}

/* ================= CALCULATION FUNCTIONS ================= */

function calculateScore(audit) {
  let score = 0;
  if (audit.hasMetaDescription) score += 15;
  if (validateNumber(audit.imagesWithoutAlt) === 0) score += 15;
  if (audit.isHTTPS) score += 15;
  if (validateNumber(audit.h1Count) === 1) score += 10;
  if (audit.hasViewport) score += 10;
  if (audit.hasCanonical) score += 5;
  if (audit.title && audit.title.length > 0) score += 5;
  if (audit.loadTime && validateNumber(audit.loadTime) < 2000) score += 10;
  if (validateNumber(audit.totalImages) > 0 && validateNumber(audit.imagesWithoutAlt) === 0) score += 5;
  if (validateNumber(audit.brokenLinks) === 0) score += 5;
  if (validateNumber(audit.inputsWithoutLabels) === 0) score += 5;
  
  return Math.round(validateNumber(score, 0, 100));
}

function calculateTotalIssues(audit) {
  let issues = 0;
  if (!audit.hasMetaDescription) issues++;
  if (validateNumber(audit.h1Count) !== 1) issues++;
  if (validateNumber(audit.imagesWithoutAlt) > 0) issues += validateNumber(audit.imagesWithoutAlt);
  if (!audit.isHTTPS) issues++;
  if (!audit.hasViewport) issues++;
  if (validateNumber(audit.brokenLinks) > 0) issues += validateNumber(audit.brokenLinks);
  if (validateNumber(audit.inputsWithoutLabels) > 0) issues++;
  if (audit.loadTime && validateNumber(audit.loadTime) > 3000) issues++;
  return validateNumber(issues);
}

function calculateWarnings(audit) {
  let warnings = 0;
  if (validateNumber(audit.imagesWithoutAlt) > 0) warnings++;
  if (validateNumber(audit.h1Count) !== 1) warnings++;
  if (!audit.hasCanonical) warnings++;
  if (validateNumber(audit.inputsWithoutLabels) > 0) warnings++;
  if (audit.loadTime && validateNumber(audit.loadTime) > 2000 && validateNumber(audit.loadTime) <= 3000) warnings++;
  if (validateNumber(audit.brokenLinks) > 0) warnings++;
  return validateNumber(warnings);
}

function calculateErrors(audit) {
  let errors = 0;
  if (!audit.hasMetaDescription) errors++;
  if (!audit.isHTTPS) errors++;
  if (!audit.hasViewport) errors++;
  if (audit.loadTime && validateNumber(audit.loadTime) > 3000) errors++;
  return validateNumber(errors);
}

function calculateStatusBreakdown(audit, score) {
  const warnings = calculateWarnings(audit);
  const errors = calculateErrors(audit);
  
  const totalChecks = [
    audit.hasMetaDescription,
    validateNumber(audit.h1Count) === 1,
    validateNumber(audit.imagesWithoutAlt) === 0,
    audit.isHTTPS,
    audit.hasViewport,
    audit.hasCanonical,
    audit.loadTime && validateNumber(audit.loadTime) < 3000,
    validateNumber(audit.brokenLinks) === 0,
    validateNumber(audit.inputsWithoutLabels) === 0
  ];
  
  const passedChecks = totalChecks.filter(check => check).length;
  
  let good = passedChecks;
  let needsAttention = warnings;
  let critical = errors;
  
  if (good === 0 && needsAttention === 0 && critical === 0) {
    good = 1;
  }
  
  const total = good + needsAttention + critical;
  
  return {
    good: validateNumber(good),
    needsAttention: validateNumber(needsAttention),
    critical: validateNumber(critical),
    total: validateNumber(total),
    goodPercent: Math.round((good / total) * 100),
    warningPercent: Math.round((needsAttention / total) * 100),
    criticalPercent: Math.round((critical / total) * 100)
  };
}

/* ================= UPDATE FUNCTIONS (SECURE) ================= */

function updateStatusBreakdown(breakdown) {
  const statusItems = document.querySelectorAll(".status-item");
  if (statusItems[0]) {
    const count = statusItems[0].querySelector(".status-count");
    if (count) count.textContent = validateNumber(breakdown.good);
  }
  if (statusItems[1]) {
    const count = statusItems[1].querySelector(".status-count");
    if (count) count.textContent = validateNumber(breakdown.needsAttention);
  }
  if (statusItems[2]) {
    const count = statusItems[2].querySelector(".status-count");
    if (count) count.textContent = validateNumber(breakdown.critical);
  }
  
  const goodBar = document.querySelector(".chart-good");
  const warningBar = document.querySelector(".chart-warning");
  const criticalBar = document.querySelector(".chart-critical");
  
  if (goodBar) goodBar.style.width = validateNumber(breakdown.goodPercent, 0, 100) + "%";
  if (warningBar) warningBar.style.width = validateNumber(breakdown.warningPercent, 0, 100) + "%";
  if (criticalBar) criticalBar.style.width = validateNumber(breakdown.criticalPercent, 0, 100) + "%";
}

function updateSecurityPerformance(audit) {
  const httpsEl = document.getElementById("httpsStatus");
  if (httpsEl) {
    httpsEl.textContent = audit.isHTTPS ? "Valid" : "Invalid";
    httpsEl.className = audit.isHTTPS ? "badge badge-success" : "badge badge-error";
  }
  
  const securityItems = document.querySelectorAll(".security-item");
  
  if (securityItems[1]) {
    const badge = securityItems[1].querySelector(".badge");
    if (badge) {
      badge.textContent = "not checked "
      badge.className =  "badge badge-error";
  }
  
  if (securityItems[2]) {
    const badge = securityItems[2].querySelector(".badge");
    if (badge) {
      badge.textContent ="not checked"
      badge.className = "badge badge-warning";
    }
  }
  
  if (securityItems[3]) {
    const badge = securityItems[3].querySelector(".badge");
    if (badge && audit.loadTime) {
      const loadTime = validateNumber(audit.loadTime);
      const loadTimeSec = (loadTime / 1000).toFixed(2);
      badge.textContent = loadTimeSec + "s";
      
      if (loadTime < 1000) {
        badge.className = "badge badge-success";
      } else if (loadTime < 3000) {
        badge.className = "badge badge-warning";
      } else {
        badge.className = "badge badge-error";
      }
    } else if (badge) {
      badge.textContent = "N/A";
      badge.className = "badge badge-neutral";
    }
  }
  }

}
function updatePagesTable(audit, url, timestamp) {
  const tbody = document.querySelector(".data-table tbody");
  if (!tbody) return;
  
  tbody.innerHTML = "";
  
  // Validate and sanitize URL
  const urlPath = sanitizeUrl(url);
  const status = audit.isHTTPS ? 200 : 400;
  const statusClass = status === 200 ? "badge-success" : "badge-error";
  const loadTime = audit.loadTime ? (validateNumber(audit.loadTime) / 1000).toFixed(1) + "s" : "—";
  const totalIssues = calculateTotalIssues(audit);
  const issueClass = totalIssues === 0 ? "issue-none" : 
                     totalIssues < 3 ? "issue-warning" : "issue-error";
  
  // Create main row using safe DOM manipulation
  const mainRow = createTableRow([
    urlPath,
    createBadge(String(status), statusClass),
    loadTime,
    createBadge(String(totalIssues), issueClass),
    timeAgo(timestamp)
  ]);
  tbody.appendChild(mainRow);
  
  // Add issue rows
  const issues = getIssueList(audit);
  issues.forEach(issue => {
    const issueBadgeClass = issue.severity === "error" ? "badge-error" : "badge-warning";
    const issueCountClass = issue.severity === "error" ? "issue-error" : "issue-warning";
    const severityText = issue.severity === "error" ? "Error" : "Warning";
    
    const issueRow = createTableRow([
      "↳ " + sanitizeText(issue.description),
      createBadge(severityText, issueBadgeClass),
      "—",
      createBadge("1", issueCountClass),
      timeAgo(timestamp)
    ], true);
    
    tbody.appendChild(issueRow);
  });
}

/* ================= SAFE DOM CREATION HELPERS ================= */

function createTableRow(cells, isIndented = false) {
  const row = document.createElement("tr");
  
  cells.forEach((content, index) => {
    const cell = document.createElement("td");
    
    if (index === 0) {
      cell.className = "url-cell";
      const span = document.createElement("span");
      span.className = "url-text";
      if (isIndented) span.style.paddingLeft = "20px";
      
      if (typeof content === 'string') {
        span.textContent = content;
      } else {
        span.appendChild(content);
      }
      cell.appendChild(span);
    } else if (index === cells.length - 1) {
      cell.className = "time-cell";
      cell.textContent = content;
    } else {
      if (typeof content === 'string') {
        cell.textContent = content;
      } else {
        cell.appendChild(content);
      }
    }
    
    row.appendChild(cell);
  });
  
  return row;
}

function createBadge(text, className) {
  const badge = document.createElement("span");
  badge.className = "badge " + className;
  badge.textContent = sanitizeText(text, 50);
  return badge;
}

function sanitizeUrl(url) {
  try {
    const urlObj = new URL(url);
    // Only allow http/https
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return "[Invalid Protocol]";
    }
    const pathname = urlObj.pathname || "/";
    return sanitizeText(pathname, 200);
  } catch {
    return "[Invalid URL]";
  }
}

function getIssueList(audit) {
  const issues = [];
  
  // Critical issues
  if (!audit.hasMetaDescription) {
    issues.push({ description: "Missing Meta Description", severity: "error" });
  }
  
  if (!audit.isHTTPS) {
    issues.push({ description: "Not Using HTTPS", severity: "error" });
  }
  
  if (!audit.hasViewport) {
    issues.push({ description: "Missing Viewport Meta Tag", severity: "error" });
  }
  
  if (audit.loadTime && validateNumber(audit.loadTime) > 3000) {
    const time = (validateNumber(audit.loadTime) / 1000).toFixed(1);
    issues.push({ description: `Slow Load Time (${time}s)`, severity: "error" });
  }
  
  // Warning issues
  const h1Count = validateNumber(audit.h1Count);
  if (h1Count !== 1) {
    issues.push({ description: `${h1Count} H1 Tags (should be 1)`, severity: "warning" });
  }
  
  const imgsWithoutAlt = validateNumber(audit.imagesWithoutAlt);
  if (imgsWithoutAlt > 0) {
    issues.push({ description: `${imgsWithoutAlt} Images Without Alt Text`, severity: "warning" });
  }
  
  if (!audit.hasCanonical) {
    issues.push({ description: "Missing Canonical Link", severity: "warning" });
  }
  
  const inputsWithoutLabels = validateNumber(audit.inputsWithoutLabels);
  if (inputsWithoutLabels > 0) {
    issues.push({ description: `${inputsWithoutLabels} Form Inputs Without Labels`, severity: "warning" });
  }
  
  if (audit.loadTime && validateNumber(audit.loadTime) > 2000 && validateNumber(audit.loadTime) <= 3000) {
    const time = (validateNumber(audit.loadTime) / 1000).toFixed(1);
    issues.push({ description: `Moderate Load Time (${time}s)`, severity: "warning" });
  }
  
  const brokenLinks = validateNumber(audit.brokenLinks);
  if (brokenLinks > 0) {
    issues.push({ description: `${brokenLinks} Broken or Empty Links`, severity: "warning" });
  }
  
  return issues;
}

function updatePerformanceGraph(history) {
  const polyline = document.querySelector(".chart-svg polyline");
  if (!polyline || !Array.isArray(history) || history.length === 0) return;
  
  const maxPoints = 10;
  const recentHistory = history.slice(-maxPoints);
  const width = 800;
  const height = 200;
  const padding = 20;
  
  if (recentHistory.length === 1) {
    const score = validateNumber(recentHistory[0].score, 0, 100);
    const y = height - padding - (score / 100) * (height - 2 * padding);
    polyline.setAttribute("points", `0,${y} ${width},${y}`);
    return;
  }
  
  const points = recentHistory.map((item, i) => {
    const x = (i / (recentHistory.length - 1)) * width;
    const score = validateNumber(item.score, 0, 100);
    const y = height - padding - (score / 100) * (height - 2 * padding);
    return `${x},${y}`;
  });
  
  polyline.setAttribute("points", points.join(" "));
}

/* ================= HELPER FUNCTIONS ================= */

function updateText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = sanitizeText(String(value));
}

function timeAgo(ts) {
  const timestamp = validateNumber(ts);
  const diff = Math.floor((Date.now() - timestamp) / 60000);
  if (diff < 1) return "Just now";
  if (diff < 60) return `${diff} min ago`;
  const hours = Math.floor(diff / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

function updateScoreRing(score) {
  const circle = document.querySelector(".score-fill");
  if (!circle) return;

  const validScore = validateNumber(score, 0, 100);
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (validScore / 100) * circumference;

  circle.style.strokeDasharray = String(circumference);
  circle.style.strokeDashoffset = String(offset);
  
  if (validScore >= 80) {
    circle.style.stroke = "#10b981";
  } else if (validScore >= 60) {
    circle.style.stroke = "#f59e0b";
  } else {
    circle.style.stroke = "#ef4444";
  }
}

function showNoDataMessage() {
  const mainContent = document.querySelector(".main-content");
  if (!mainContent) return;
  
  mainContent.innerHTML = "";
  
  const container = document.createElement("div");
  container.style.cssText = "text-align: center; padding: 100px 20px;";
  
  const title = document.createElement("h2");
  title.textContent = "No Audit Data Available";
  container.appendChild(title);
  
  const message = document.createElement("p");
  message.style.margin = "20px 0";
  message.textContent = "Run an audit from the extension popup to see results here.";
  container.appendChild(message);
  
  const btn = document.createElement("button");
  btn.className = "btn-primary";
  btn.textContent = "Close Dashboard";
  btn.addEventListener("click", () => window.close());
  container.appendChild(btn);
  
  mainContent.appendChild(container);
}

function showErrorMessage(errorText) {
  const mainContent = document.querySelector(".main-content");
  if (!mainContent) return;
  
  mainContent.innerHTML = "";
  
  const container = document.createElement("div");
  container.style.cssText = "text-align: center; padding: 100px 20px;";
  
  const title = document.createElement("h2");
  title.textContent = "Error Loading Audit Data";
  container.appendChild(title);
  
  const message = document.createElement("p");
  message.style.margin = "20px 0";
  message.textContent = sanitizeText(errorText);
  container.appendChild(message);
  
  mainContent.appendChild(container);
}

function setupEventListeners() {
  const newAuditBtn = document.querySelector(".btn-outline");
  if (newAuditBtn) {
    newAuditBtn.addEventListener("click", () => {
      alert("Please use the extension popup to run a new audit on the active tab.");
    });
  }
  
  const exportJsonBtn = document.getElementById("exportJsonBtn");
  if (exportJsonBtn) {
    exportJsonBtn.addEventListener("click", exportAsJson);
  }

  const exportCsvBtn = document.getElementById("exportCsvBtn");
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener("click", exportAsCsv);
  }
}

// Import export functions from previous artifact
// (exportAsJson, exportAsCsv, csvEscape, downloadFile, showExportSuccess functions would go here)