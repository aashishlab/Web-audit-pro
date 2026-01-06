// document.getElementById("openDashboard").addEventListener("click", () => {
//   chrome.tabs.create({
//     url: chrome.runtime.getURL("dashboard.html")
//   });
// });



// document.addEventListener("DOMContentLoaded", () => {
//   const btn = document.getElementById("auditBtn");
//   const results = document.getElementById("results");

//   btn.addEventListener("click", async () => {
//     let [tab] = await chrome.tabs.query({
//       active: true,
//       currentWindow: true
//     });

//     chrome.scripting.executeScript(
//       {
//         target: { tabId: tab.id },
//         func: auditPage
//       },
//       (response) => {
//         const data = response[0].result;
//         showResults(data);
//       }
//     );
//   });
//   chrome.storage.local.set({
//   latestAudit: {
//     url: tab.url,
//     timestamp: Date.now(),
//     audit: data
//   }
// });


//   function showResults(data) {
//     results.innerHTML = `
//       <p><b>Title:</b> ${data.title}</p>
//       <p><b>Meta Description:</b> ${data.hasMetaDescription ? "Yes" : "No"}</p>
//       <p><b>Images without ALT:</b> ${data.imagesWithoutAlt}</p>
//       <p><b>Secure (HTTPS):</b> ${data.isHTTPS ? "Yes" : "No"}</p>
//     `;
//   }
// });

// // This function runs INSIDE the website
// function auditPage() {
//   return {
//     title: document.title,
//     hasMetaDescription: !!document.querySelector("meta[name='description']"),
//     imagesWithoutAlt: document.querySelectorAll("img:not([alt])").length,
//     isHTTPS: location.protocol === "https:"
//   };
// }
// Open dashboard in new tab
// document.addEventListener("DOMContentLoaded", () => {
//   console.log("Popup JS loaded");

//   const auditBtn = document.getElementById("auditBtn");
//   const openDashboardBtn = document.getElementById("openDashboard");
//   const results = document.getElementById("results");

//   if (!openDashboardBtn) {
//     console.error("openDashboard button not found");
//     return;
//   }

//   auditBtn.addEventListener("click", async () => {
//     let [tab] = await chrome.tabs.query({
//       active: true,
//       currentWindow: true
//     });

//     chrome.scripting.executeScript(
//       {
//         target: { tabId: tab.id },
//         func: auditPage
//       },
//       (response) => {
//         const data = response[0].result;

//         results.innerHTML =  `
//     <p><b>Title:</b> ${data.title}</p>    <p><b>Meta Description:</b> ${data.hasMetaDescription ? "Yes" : "No"}</p>
//     <p><b>Images without ALT:</b> ${data.imagesWithoutAlt}</p>
//    <p><b>Secure (HTTPS):</b> ${data.isHTTPS ? "Yes" : "No"}</p>
//  `;

//         chrome.storage.local.set({
//           latestAudit: {
//             url: tab.url,
//             timestamp: Date.now(),
//             audit: data
//           }
//         });
//       }
//     );
//   });

//   openDashboardBtn.addEventListener("click", function () {
//     console.log("Open Dashboard clicked");

//     chrome.storage.local.get("latestAudit", function (result) {
//       if (!result.latestAudit) {
//         alert("Please run audit first");
//         return;
//       }

//       chrome.tabs.create({
//         url: chrome.runtime.getURL("dashboard.html")
//       });
//     });
//   });
// });

// function auditPage() {
//   return {
//     title: document.title,
//     hasMetaDescription: !!document.querySelector("meta[name='description']"),
//     imagesWithoutAlt: document.querySelectorAll("img:not([alt])").length,
//     isHTTPS: location.protocol === "https:"
//   };
// }

// Security: Blocked origins for sensitive sites
const BLOCKED_ORIGINS = [
  'chrome://',
  'chrome-extension://',
  'edge://',
  'about:',
  'file://',
  'view-source:',
  'javascript:',
  'data:'
];

const SENSITIVE_KEYWORDS = ['bank', 'login', 'signin', 'account', 'payment', 'checkout'];

document.addEventListener("DOMContentLoaded", () => {
  const auditBtn = document.getElementById("auditBtn");
  const openDashboardBtn = document.getElementById("openDashboard");
  const results = document.getElementById("results");

  const browserAPI = typeof browser !== "undefined" ? browser : chrome;

  // -------- RUN AUDIT --------
  auditBtn.addEventListener("click", async () => {
    results.innerText = "🔍 Running audit...";

    let [tab] = await browserAPI.tabs.query({
      active: true,
      currentWindow: true
    });

    // Validation: Must be HTTP/HTTPS
    if (!tab.url.startsWith('http://') && !tab.url.startsWith('https://')) {
      results.innerHTML = `
        <b>❌ Invalid Page Type</b><br>
        Can only audit web pages (http/https)
      `;
      return;
    }

    // Security Check 1: Block restricted origins
    if (BLOCKED_ORIGINS.some(origin => tab.url.startsWith(origin))) {
      results.innerHTML = `
        <b>❌ Security Restriction</b><br>
        Cannot audit browser internal pages for security reasons.
      `;
      return;
    }

    // Security Check 2: Warn on sensitive sites
    const url = tab.url.toLowerCase();
    if (SENSITIVE_KEYWORDS.some(keyword => url.includes(keyword))) {
      showSensitiveSiteWarning(tab, browserAPI, results);
      return;
    }

    // Run audit normally
    runAudit(tab, browserAPI, results);
  });

  // -------- OPEN DASHBOARD --------
  openDashboardBtn.addEventListener("click", () => {
    browserAPI.tabs.create({
      url: browserAPI.runtime.getURL("dashboard.html")
    });
  });
});

/* -------- Sensitive Site Warning -------- */
function showSensitiveSiteWarning(tab, browserAPI, results) {
  results.innerHTML = `
    <b>⚠️ Sensitive Site Detected</b><br>
    This may be a login or banking page. 
    Audit data is stored locally only.<br>
    <button id="continueAudit" style="margin-top: 10px; padding: 5px 10px;">
      Continue Audit
    </button>
    <button id="cancelAudit" style="margin-top: 10px; padding: 5px 10px;">
      Cancel
    </button>
  `;
  
  const continueBtn = document.getElementById("continueAudit");
  const cancelBtn = document.getElementById("cancelAudit");
  
  if (continueBtn) {
    continueBtn.addEventListener("click", () => {
      runAudit(tab, browserAPI, results);
    }, { once: true });
  }
  
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      results.textContent = "Audit cancelled for security.";
    }, { once: true });
  }
}

/* -------- Main Audit Function -------- */
function runAudit(tab, browserAPI, results) {
  browserAPI.scripting.executeScript(
    {
      target: { tabId: tab.id },
      func: auditPage
    },
    (res) => {
      // Check for runtime errors
      if (browserAPI.runtime.lastError) {
        results.innerHTML = `
          <b>❌ Audit Failed</b><br>
          ${escapeHtml(browserAPI.runtime.lastError.message)}<br>
          <small>This site may have security restrictions (CSP).</small>
        `;
        return;
      }

      if (!res || !res[0] || !res[0].result) {
        results.innerHTML = `
          <b>❌ Audit Failed</b><br>
          Unable to access page. Check permissions.
        `;
        return;
      }

      const audit = res[0].result;
      const timestamp = Date.now();

      // Sanitize collected data before storing
      const sanitizedAudit = sanitizeAuditData(audit);

      // Calculate scores
      const scores = calculateScores(sanitizedAudit);

      // Get or initialize audit history
      browserAPI.storage.local.get(["auditHistory"], (result) => {
        let history = result.auditHistory || [];
        
        history.push({
          url: sanitizeUrl(tab.url),
          timestamp: timestamp,
          score: scores.overall,
          audit: sanitizedAudit
        });

        if (history.length > 10) {
          history = history.slice(-10);
        }

        // Save with error handling
        browserAPI.storage.local.set({
          latestAudit: {
            url: sanitizeUrl(tab.url),
            timestamp: timestamp,
            audit: sanitizedAudit,
            scores: scores
          },
          auditHistory: history
        }, () => {
          // Check for storage errors
          if (browserAPI.runtime.lastError) {
            console.error('Storage error:', browserAPI.runtime.lastError);
            displayError(results, 'Failed to save audit data. Storage may be full.');
            return;
          }
          
          // Display success
          displayAuditResults(results, sanitizedAudit, scores);
        });
      });
    }
  );
}

/* -------- Display Functions (XSS Safe) -------- */
function displayAuditResults(resultsEl, audit, scores) {
  // Use textContent for safety, then build HTML structure
  resultsEl.innerHTML = ''; // Clear first
  
  const fragment = document.createDocumentFragment();
  
  // Create elements safely
  const title = document.createElement('b');
  title.textContent = '✅ Audit Complete';
  fragment.appendChild(title);
  fragment.appendChild(document.createElement('br'));
  
  const score = document.createElement('b');
  score.textContent = `Overall Score: ${scores.overall}%`;
  fragment.appendChild(score);
  fragment.appendChild(document.createElement('br'));
  
  const details = [
    `Title: ${audit.title}`,
    `Meta Description: ${audit.hasMetaDescription ? "✓" : "✗"}`,
    `Images without ALT: ${audit.imagesWithoutAlt}`,
    `HTTPS: ${audit.isHTTPS ? "✓" : "✗"}`,
    `H1 Tags: ${audit.h1Count}`,
    `Load Time: ${audit.loadTime ? audit.loadTime + "ms" : "N/A"}`
  ];
  
  details.forEach(detail => {
    const line = document.createElement('div');
    line.textContent = detail;
    fragment.appendChild(line);
  });
  
  resultsEl.appendChild(fragment);
}

function displayError(resultsEl, message) {
  resultsEl.innerHTML = '';
  const errorDiv = document.createElement('div');
  const errorTitle = document.createElement('b');
  errorTitle.textContent = '⚠️ Warning';
  errorDiv.appendChild(errorTitle);
  errorDiv.appendChild(document.createElement('br'));
  const errorMsg = document.createElement('span');
  errorMsg.textContent = message;
  errorDiv.appendChild(errorMsg);
  resultsEl.appendChild(errorDiv);
}

/* -------- HTML Escaping -------- */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/* -------- Data Sanitization -------- */
function sanitizeText(text, maxLength = 200) {
  if (!text) return "";
  
  // Truncate first to prevent ReDoS
  text = String(text).substring(0, maxLength);
  
  // Remove potential PII
  return text
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED]')
    .replace(/\b\d{16}\b/g, '[REDACTED]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL]')
    .replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, '[PHONE]');
}

function sanitizeUrl(url) {
  try {
    const urlObj = new URL(url);
    
    // Only allow http/https protocols
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return "[Invalid Protocol]";
    }
    
    // Remove query params and hash (may contain sensitive data)
    return urlObj.origin + urlObj.pathname;
  } catch {
    return "[Invalid URL]";
  }
}

function sanitizeAuditData(audit) {
  return {
    ...audit,
    title: sanitizeText(audit.title, 100),
    metaDescription: sanitizeText(audit.metaDescription, 200),
    h1Texts: audit.h1Texts ? audit.h1Texts.map(t => sanitizeText(t, 100)) : [],
    url: sanitizeUrl(audit.url)
  };
}

/* -------- Calculate Scores -------- */
function calculateScores(audit) {
  let overall = 0;
  let seo = 0;
  let accessibility = 0;
  let security = 0;
  let performance = 0;

  // SEO Score (35 points)
  if (audit.hasMetaDescription) seo += 15;
  if (audit.h1Count === 1) seo += 10;
  if (audit.title && audit.title.length > 0) seo += 5;
  if (audit.hasCanonical) seo += 5;

  // Accessibility Score (25 points)
  if (audit.imagesWithoutAlt === 0 && audit.totalImages > 0) accessibility += 15;
  if (audit.hasViewport) accessibility += 10;

  // Security Score (25 points)
  if (audit.isHTTPS) security += 15;
  if (audit.hasRobotsTxt) security += 5;
  if (audit.hasSitemap) security += 5;

  // Performance Score (15 points)
  if (audit.loadTime) {
    if (audit.loadTime < 1000) performance += 15;
    else if (audit.loadTime < 2000) performance += 10;
    else if (audit.loadTime < 3000) performance += 5;
  }

  overall = seo + accessibility + security + performance;

  return {
    overall: Math.round(overall),
    seo: Math.round((seo / 35) * 100),
    accessibility: Math.round((accessibility / 25) * 100),
    security: Math.round((security / 25) * 100),
    performance: Math.round((performance / 15) * 100)
  };
}

/* ======================================================
   IMPORTANT: This function runs INSIDE the website
   - NO access to Chrome Extension APIs
   - Can ONLY access website's DOM and browser APIs
   - Read-only operations for security
   ====================================================== */
function auditPage() {
  try {
    const nav = performance.getEntriesByType("navigation")[0];

    return {
      // Basic Info (sanitized later)
      title: document.title || "No Title",
      url: window.location.href,

      // SEO
      hasMetaDescription: !!document.querySelector("meta[name='description']"),
      metaDescription: document.querySelector("meta[name='description']")?.content || "",
      h1Count: document.querySelectorAll("h1").length,
      h1Texts: Array.from(document.querySelectorAll("h1")).map(h => h.innerText.substring(0, 50)),
      hasCanonical: !!document.querySelector("link[rel='canonical']"),

      // Accessibility
      imagesWithoutAlt: document.querySelectorAll("img:not([alt])").length,
      totalImages: document.querySelectorAll("img").length,
      hasViewport: !!document.querySelector("meta[name='viewport']"),
      
      // Links
      totalLinks: document.querySelectorAll("a[href]").length,
      externalLinks: document.querySelectorAll("a[href^='http']:not([href*='" + location.hostname + "'])").length,
      brokenLinks: document.querySelectorAll("a[href='#'], a[href='']").length,

      // Security
      isHTTPS: location.protocol === "https:",
      hasRobotsTxt: false,
      hasSitemap: false,

      // Performance
      loadTime: nav ? Math.round(nav.loadEventEnd - nav.startTime) : null,
      domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : null,
      firstPaint: performance.getEntriesByName("first-paint")[0]?.startTime || null,

      // Structure
      headingsCount: {
        h1: document.querySelectorAll("h1").length,
        h2: document.querySelectorAll("h2").length,
        h3: document.querySelectorAll("h3").length,
        h4: document.querySelectorAll("h4").length,
        h5: document.querySelectorAll("h5").length,
        h6: document.querySelectorAll("h6").length
      },

      // Forms
      formsCount: document.querySelectorAll("form").length,
      inputsWithoutLabels: Array.from(document.querySelectorAll("input:not([type='hidden'])")).filter(
        input => !input.hasAttribute("aria-label") && 
                 !input.hasAttribute("aria-labelledby") &&
                 !document.querySelector(`label[for="${input.id}"]`)
      ).length,

      // Scripts & Styles
      scriptsCount: document.querySelectorAll("script").length,
      stylesheetsCount: document.querySelectorAll("link[rel='stylesheet']").length,

      // Mobile
      isMobileFriendly: !!document.querySelector("meta[name='viewport']") && 
                        window.innerWidth <= 768,

      // Content Analysis
      wordCount: document.body.innerText.trim().split(/\s+/).length,
      hasDoctype: document.doctype !== null,
      lang: document.documentElement.lang || "not set",

      // Open Graph / Social
      hasOgTitle: !!document.querySelector("meta[property='og:title']"),
      hasOgDescription: !!document.querySelector("meta[property='og:description']"),
      hasOgImage: !!document.querySelector("meta[property='og:image']"),

      // Structured Data
      hasStructuredData: !!document.querySelector('script[type="application/ld+json"]')
    };
  } catch (error) {
    // Return error object if audit fails
    return {
      error: true,
      message: error.message
    };
  }
}