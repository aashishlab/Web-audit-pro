document.addEventListener("DOMContentLoaded", () => {
  const browserAPI = typeof browser !== "undefined" ? browser : chrome;

  browserAPI.storage.local.get(["latestAudit"], (result) => {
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

    // Update header
    updateHeader(audit, timestamp, url, scores);

    // Generate all issues
    const allIssues = generateAllIssues(audit);

    // Display issues
    displayIssues(allIssues);

    // Setup filters
    setupFilters(allIssues);

    // Setup event listeners
    setupEventListeners(allIssues);
  });
});

/* ============ VALIDATION ============ */
function isValidAuditData(data) {
  return data && 
         typeof data === 'object' && 
         data.audit && 
         typeof data.audit === 'object' &&
         typeof data.timestamp === 'number';
}

function showErrorMessage(message) {
  const container = document.getElementById('issuesContainer');
  if (!container) return;
  
  container.innerHTML = '';
  
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'text-align: center; padding: 60px 20px;';
  
  const title = document.createElement('h2');
  title.textContent = 'Error';
  title.style.color = '#ef4444';
  
  const msg = document.createElement('p');
  msg.style.cssText = 'color: #888; margin: 20px 0;';
  msg.textContent = sanitizeText(message);
  
  wrapper.appendChild(title);
  wrapper.appendChild(msg);
  
  container.appendChild(wrapper);
}

/* ============ GENERATE ALL ISSUES ============ */
function generateAllIssues(audit) {
  const issues = {
    seo: [],
    accessibility: [],
    performance: [],
    security: [],
    structure: [],
    content: []
  };

  // ===== SEO ISSUES =====
  if (!audit.hasMetaDescription) {
    issues.seo.push({
      severity: 'critical',
      title: 'Missing Meta Description',
      description: 'Your page does not have a meta description tag. This is crucial for search engine results.',
      impact: 'Search engines may display random text from your page in search results, reducing click-through rates.',
      recommendation: 'Add a meta description tag with 150-160 characters describing your page content.',
      code: '<meta name="description" content="Your page description here">'
    });
  } else if (audit.metaDescription && audit.metaDescription.length < 120) {
    issues.seo.push({
      severity: 'warning',
      title: 'Short Meta Description',
      description: `Your meta description is only ${audit.metaDescription.length} characters. Recommended: 150-160 characters.`,
      impact: 'Short meta descriptions may not fully utilize available space in search results.',
      recommendation: 'Expand your meta description to better describe your page content.',
      details: sanitizeText(audit.metaDescription, 200)
    });
  } else if (audit.metaDescription && audit.metaDescription.length > 160) {
    issues.seo.push({
      severity: 'info',
      title: 'Long Meta Description',
      description: `Your meta description is ${audit.metaDescription.length} characters. May be truncated in search results.`,
      impact: 'Search engines may cut off text after 160 characters.',
      recommendation: 'Shorten to 150-160 characters for optimal display.',
      details: sanitizeText(audit.metaDescription, 200)
    });
  }

  if (validateNumber(audit.h1Count) === 0) {
    issues.seo.push({
      severity: 'critical',
      title: 'No H1 Heading Found',
      description: 'Your page has no H1 heading tag. Every page should have exactly one H1.',
      impact: 'Search engines and screen readers use H1 tags to understand page structure and main topic.',
      recommendation: 'Add one H1 tag with your main page heading.',
      code: '<h1>Your Main Page Heading</h1>'
    });
  } else if (validateNumber(audit.h1Count) > 1) {
    issues.seo.push({
      severity: 'warning',
      title: `Multiple H1 Headings (${audit.h1Count} found)`,
      description: 'Your page has multiple H1 tags. Best practice is to have exactly one H1 per page.',
      impact: 'Multiple H1 tags can confuse search engines about your page topic.',
      recommendation: 'Use only one H1 for the main heading, use H2-H6 for subheadings.',
      details: Array.isArray(audit.h1Texts) ? 
        audit.h1Texts.map((t, i) => `H1 #${i+1}: ${sanitizeText(t, 100)}`).join('\n') : ''
    });
  }

  if (!audit.hasCanonical) {
    issues.seo.push({
      severity: 'info',
      title: 'Missing Canonical Link',
      description: 'No canonical link tag found. This helps prevent duplicate content issues.',
      impact: 'Search engines may index duplicate versions of your page.',
      recommendation: 'Add a canonical link tag to specify the preferred version of this page.',
      code: '<link rel="canonical" href="https://yoursite.com/page">'
    });
  }

  if (!audit.title || audit.title.length === 0) {
    issues.seo.push({
      severity: 'critical',
      title: 'Missing Page Title',
      description: 'Your page has no title tag.',
      impact: 'Critical for SEO and browser tabs. Without it, your page appears as "Untitled".',
      recommendation: 'Add a descriptive title tag (50-60 characters).',
      code: '<title>Your Page Title Here</title>'
    });
  } else if (audit.title.length < 30) {
    issues.seo.push({
      severity: 'warning',
      title: 'Short Page Title',
      description: `Title is only ${audit.title.length} characters. Recommended: 50-60 characters.`,
      impact: 'Short titles may not be fully descriptive in search results.',
      recommendation: 'Expand your title to be more descriptive.',
      details: sanitizeText(audit.title, 100)
    });
  } else if (audit.title.length > 60) {
    issues.seo.push({
      severity: 'info',
      title: 'Long Page Title',
      description: `Title is ${audit.title.length} characters. May be truncated in search results.`,
      impact: 'Search engines typically display only 50-60 characters.',
      recommendation: 'Shorten to 50-60 characters.',
      details: sanitizeText(audit.title, 100)
    });
  }

  // ===== ACCESSIBILITY ISSUES =====
  const imagesNoAlt = validateNumber(audit.imagesWithoutAlt);
  const totalImages = validateNumber(audit.totalImages);

  if (imagesNoAlt > 0) {
    issues.accessibility.push({
      severity: 'critical',
      title: `${imagesNoAlt} Images Without Alt Text`,
      description: `${imagesNoAlt} out of ${totalImages} images are missing alt attributes.`,
      impact: 'Screen readers cannot describe these images to visually impaired users. Also affects SEO.',
      recommendation: 'Add descriptive alt text to all images. Use alt="" for decorative images.',
      code: '<img src="image.jpg" alt="Description of image">'
    });
  }

  if (!audit.hasViewport) {
    issues.accessibility.push({
      severity: 'critical',
      title: 'Missing Viewport Meta Tag',
      description: 'No viewport meta tag found. Essential for responsive mobile design.',
      impact: 'Page may not display correctly on mobile devices.',
      recommendation: 'Add viewport meta tag to <head> section.',
      code: '<meta name="viewport" content="width=device-width, initial-scale=1.0">'
    });
  }

  const inputsNoLabels = validateNumber(audit.inputsWithoutLabels);
  if (inputsNoLabels > 0) {
    issues.accessibility.push({
      severity: 'warning',
      title: `${inputsNoLabels} Form Inputs Without Labels`,
      description: `${inputsNoLabels} form inputs lack proper labels or aria-label attributes.`,
      impact: 'Screen reader users cannot identify what each input field is for.',
      recommendation: 'Add <label> tags or aria-label attributes to all form inputs.',
      code: '<label for="email">Email:</label>\n<input type="email" id="email" name="email">'
    });
  }

  if (audit.lang === "not set" || !audit.lang) {
    issues.accessibility.push({
      severity: 'warning',
      title: 'Missing Language Attribute',
      description: 'The HTML element is missing the lang attribute.',
      impact: 'Screen readers may not pronounce text correctly.',
      recommendation: 'Add lang attribute to <html> tag.',
      code: '<html lang="en">'
    });
  }

  // ===== PERFORMANCE ISSUES =====
  const loadTime = validateNumber(audit.loadTime);
  
  if (loadTime > 3000) {
    issues.performance.push({
      severity: 'critical',
      title: `Slow Load Time (${(loadTime / 1000).toFixed(2)}s)`,
      description: 'Page load time exceeds 3 seconds, which is considered slow.',
      impact: 'Slow pages increase bounce rate. Google considers page speed in rankings.',
      recommendation: 'Optimize images, minify CSS/JS, enable caching, use a CDN.',
      details: `Load: ${(loadTime / 1000).toFixed(2)}s\nDOM Ready: ${audit.domContentLoaded ? (audit.domContentLoaded / 1000).toFixed(2) + 's' : 'N/A'}`
    });
  } else if (loadTime > 2000) {
    issues.performance.push({
      severity: 'warning',
      title: `Moderate Load Time (${(loadTime / 1000).toFixed(2)}s)`,
      description: 'Page load time is between 2-3 seconds. Room for improvement.',
      impact: 'Users expect pages to load in under 2 seconds.',
      recommendation: 'Optimize images and reduce resource size.',
      details: `Load: ${(loadTime / 1000).toFixed(2)}s\nDOM Ready: ${audit.domContentLoaded ? (audit.domContentLoaded / 1000).toFixed(2) + 's' : 'N/A'}`
    });
  }

  const scriptsCount = validateNumber(audit.scriptsCount);
  if (scriptsCount > 20) {
    issues.performance.push({
      severity: 'warning',
      title: `High Number of Scripts (${scriptsCount})`,
      description: 'Page loads a large number of JavaScript files.',
      impact: 'Multiple script files increase load time and complexity.',
      recommendation: 'Combine and minify scripts. Consider using bundling tools.',
      details: `Total scripts: ${scriptsCount}`
    });
  }

  const stylesCount = validateNumber(audit.stylesheetsCount);
  if (stylesCount > 10) {
    issues.performance.push({
      severity: 'info',
      title: `Multiple Stylesheets (${stylesCount})`,
      description: 'Page loads multiple CSS files.',
      impact: 'Each stylesheet is a separate HTTP request.',
      recommendation: 'Combine CSS files to reduce requests.',
      details: `Total stylesheets: ${stylesCount}`
    });
  }

  // ===== SECURITY ISSUES =====
  if (!audit.isHTTPS) {
    issues.security.push({
      severity: 'critical',
      title: 'Not Using HTTPS',
      description: 'Your site is not using HTTPS encryption.',
      impact: 'Data transmitted is not encrypted. Browsers show "Not Secure" warning. Hurts SEO rankings.',
      recommendation: 'Install an SSL certificate and redirect all HTTP traffic to HTTPS.',
      details: 'HTTPS is now a standard requirement for all websites.'
    });
  }

  // ===== STRUCTURE ISSUES =====
  if (!audit.hasDoctype) {
    issues.structure.push({
      severity: 'warning',
      title: 'Missing DOCTYPE Declaration',
      description: 'Your HTML document is missing a DOCTYPE declaration.',
      impact: 'Browsers may render your page in quirks mode, causing display inconsistencies.',
      recommendation: 'Add DOCTYPE declaration at the very beginning of your HTML.',
      code: '<!DOCTYPE html>'
    });
  }

  const brokenLinks = validateNumber(audit.brokenLinks);
  if (brokenLinks > 0) {
    issues.structure.push({
      severity: 'warning',
      title: `${brokenLinks} Broken or Empty Links`,
      description: `Found ${brokenLinks} links with empty href or href="#"`,
      impact: 'Broken links create poor user experience and can hurt SEO.',
      recommendation: 'Fix or remove links with empty or placeholder hrefs.',
      details: 'Empty links: href="" or href="#"'
    });
  }

  const totalLinks = validateNumber(audit.totalLinks);
  if (totalLinks > 100) {
    issues.structure.push({
      severity: 'info',
      title: `High Number of Links (${totalLinks})`,
      description: 'Page has a very large number of links.',
      impact: 'Too many links can dilute link equity and overwhelm users.',
      recommendation: 'Consider if all links are necessary. Aim for under 100 links per page.',
      details: `Total links: ${totalLinks}\nExternal links: ${audit.externalLinks || 0}`
    });
  }

  // ===== CONTENT ISSUES =====
  const wordCount = validateNumber(audit.wordCount);
  if (wordCount < 300) {
    issues.content.push({
      severity: 'warning',
      title: `Low Word Count (${wordCount} words)`,
      description: 'Page has very little text content.',
      impact: 'Thin content may not rank well in search engines.',
      recommendation: 'Add more valuable content. Aim for at least 300 words for content pages.',
      details: `Current word count: ${wordCount}`
    });
  }

  // Open Graph / Social
  if (!audit.hasOgTitle && !audit.hasOgDescription && !audit.hasOgImage) {
    issues.content.push({
      severity: 'info',
      title: 'Missing Open Graph Tags',
      description: 'No Open Graph meta tags found for social media sharing.',
      impact: 'When shared on social media, your page may not display properly.',
      recommendation: 'Add Open Graph tags for better social media appearance.',
      code: '<meta property="og:title" content="Page Title">\n<meta property="og:description" content="Description">\n<meta property="og:image" content="image.jpg">'
    });
  } else {
    if (!audit.hasOgTitle) {
      issues.content.push({
        severity: 'info',
        title: 'Missing Open Graph Title',
        description: 'No og:title meta tag found.',
        recommendation: 'Add og:title for social media sharing.',
        code: '<meta property="og:title" content="Page Title">'
      });
    }
    if (!audit.hasOgImage) {
      issues.content.push({
        severity: 'info',
        title: 'Missing Open Graph Image',
        description: 'No og:image meta tag found.',
        recommendation: 'Add og:image for social media previews.',
        code: '<meta property="og:image" content="https://yoursite.com/image.jpg">'
      });
    }
  }

  if (!audit.hasStructuredData) {
    issues.content.push({
      severity: 'info',
      title: 'No Structured Data Found',
      description: 'No Schema.org structured data detected.',
      impact: 'Missing out on rich snippets in search results.',
      recommendation: 'Add JSON-LD structured data for your content type.',
      code: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "Page Name"\n}\n</script>'
    });
  }

  return issues;
}

/* ============ DISPLAY ISSUES ============ */
function displayIssues(allIssues) {
  const container = document.getElementById('issuesContainer');
  container.innerHTML = '';

  const categories = [
    { key: 'seo', title: 'SEO Issues', icon: '🔍', subtitle: 'Search Engine Optimization' },
    { key: 'accessibility', title: 'Accessibility Issues', icon: '♿', subtitle: 'Usability for all users' },
    { key: 'performance', title: 'Performance Issues', icon: '⚡', subtitle: 'Speed and optimization' },
    { key: 'security', title: 'Security Issues', icon: '🔒', subtitle: 'Safety and encryption' },
    { key: 'structure', title: 'Structure Issues', icon: '🏗️', subtitle: 'HTML structure and links' },
    { key: 'content', title: 'Content & Meta', icon: '📝', subtitle: 'Content quality and metadata' }
  ];

  let hasAnyIssues = false;

  categories.forEach(category => {
    const issues = allIssues[category.key];
    if (issues.length === 0) return;

    hasAnyIssues = true;

    const categoryDiv = createCategorySection(category, issues);
    container.appendChild(categoryDiv);
  });

  if (!hasAnyIssues) {
    // SECURE: Create DOM elements instead of innerHTML
    const noIssuesDiv = document.createElement('div');
    noIssuesDiv.className = 'no-issues';
    
    const iconDiv = document.createElement('div');
    iconDiv.className = 'no-issues-icon';
    iconDiv.textContent = '✅';
    
    const title = document.createElement('h2');
    title.textContent = 'No Issues Found!';
    
    const message = document.createElement('p');
    message.style.color = '#888';
    message.textContent = 'Your page passed all audit checks. Great job!';
    
    noIssuesDiv.appendChild(iconDiv);
    noIssuesDiv.appendChild(title);
    noIssuesDiv.appendChild(message);
    
    container.appendChild(noIssuesDiv);
  }
}

function createCategorySection(category, issues) {
  const section = document.createElement('div');
  section.className = 'issue-category';
  section.setAttribute('data-category', category.key);

  // Category Header - SECURE: No innerHTML
  const header = document.createElement('div');
  header.className = 'category-header';
  
  const iconDiv = document.createElement('div');
  iconDiv.className = 'category-icon';
  iconDiv.textContent = category.icon;
  
  const infoDiv = document.createElement('div');
  infoDiv.className = 'category-info';
  
  const titleDiv = document.createElement('div');
  titleDiv.className = 'category-title';
  titleDiv.textContent = sanitizeText(category.title);
  
  const subtitleDiv = document.createElement('div');
  subtitleDiv.className = 'category-subtitle';
  subtitleDiv.textContent = sanitizeText(category.subtitle);
  
  infoDiv.appendChild(titleDiv);
  infoDiv.appendChild(subtitleDiv);
  
  const countDiv = document.createElement('div');
  countDiv.className = 'category-count';
  countDiv.textContent = issues.length;
  
  const toggleDiv = document.createElement('div');
  toggleDiv.className = 'toggle-icon';
  toggleDiv.textContent = '▼';
  
  header.appendChild(iconDiv);
  header.appendChild(infoDiv);
  header.appendChild(countDiv);
  header.appendChild(toggleDiv);

  // Collapsible content
  const content = document.createElement('div');
  content.className = 'collapsible-content expanded';

  const issueList = document.createElement('div');
  issueList.className = 'issue-list';

  issues.forEach(issue => {
    const card = createIssueCard(issue);
    issueList.appendChild(card);
  });

  content.appendChild(issueList);

  // Toggle functionality
  header.addEventListener('click', () => {
    content.classList.toggle('expanded');
    toggleDiv.classList.toggle('rotated');
  });

  section.appendChild(header);
  section.appendChild(content);

  return section;
}

function createIssueCard(issue) {
  const card = document.createElement('div');
  card.className = `issue-card ${issue.severity}`;
  card.setAttribute('data-severity', issue.severity);

  const headerRow = document.createElement('div');
  headerRow.className = 'issue-header-row';

  const title = document.createElement('div');
  title.className = 'issue-title';
  title.textContent = sanitizeText(issue.title, 200);

  const severity = document.createElement('span');
  severity.className = `issue-severity ${issue.severity}`;
  severity.textContent = issue.severity;

  headerRow.appendChild(title);
  headerRow.appendChild(severity);
  card.appendChild(headerRow);

  // Description
  const desc = document.createElement('div');
  desc.className = 'issue-description';
  desc.textContent = sanitizeText(issue.description, 500);
  card.appendChild(desc);

  // Impact - SECURE: No innerHTML
  if (issue.impact) {
    const impact = document.createElement('div');
    impact.className = 'issue-impact';
    
    const impactLabel = document.createElement('strong');
    impactLabel.textContent = 'Impact: ';
    impact.appendChild(impactLabel);
    
    const impactText = document.createTextNode(sanitizeText(issue.impact, 500));
    impact.appendChild(impactText);
    
    card.appendChild(impact);
  }

  // Recommendation - SECURE: No innerHTML
  if (issue.recommendation) {
    const rec = document.createElement('div');
    rec.className = 'issue-recommendation';
    
    const recLabel = document.createElement('strong');
    recLabel.textContent = 'How to Fix: ';
    recLabel.style.display = 'block';
    recLabel.style.marginBottom = '5px';
    rec.appendChild(recLabel);
    
    const recText = document.createTextNode(sanitizeText(issue.recommendation, 500));
    rec.appendChild(recText);
    
    card.appendChild(rec);
  }

  // Code example
  if (issue.code) {
    const code = document.createElement('div');
    code.className = 'issue-details';
    code.textContent = sanitizeText(issue.code, 500);
    card.appendChild(code);
  }

  // Additional details
  if (issue.details) {
    const details = document.createElement('div');
    details.className = 'issue-details';
    details.textContent = sanitizeText(issue.details, 500);
    card.appendChild(details);
  }

  return card;
}

/* ============ HEADER & FILTERS ============ */
function updateHeader(audit, timestamp, url, scores) {
  document.getElementById('siteTitle').textContent = sanitizeText(audit.title || url, 100);
  document.getElementById('auditDate').textContent = `Audit Date: ${new Date(timestamp).toLocaleString()}`;

  const allIssues = generateAllIssues(audit);
  let critical = 0, warning = 0, info = 0;

  Object.values(allIssues).forEach(categoryIssues => {
    categoryIssues.forEach(issue => {
      if (issue.severity === 'critical') critical++;
      else if (issue.severity === 'warning') warning++;
      else if (issue.severity === 'info') info++;
    });
  });

  document.getElementById('criticalCount').textContent = critical;
  document.getElementById('warningCount').textContent = warning;
  document.getElementById('infoCount').textContent = info;
  document.getElementById('totalScore').textContent = (scores?.overall || 0) + '%';
}

function setupFilters(allIssues) {
  const filterBtns = document.querySelectorAll('.filter-btn');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');
      filterIssues(filter);
    });
  });
}

function filterIssues(filter) {
  const cards = document.querySelectorAll('.issue-card');

  cards.forEach(card => {
    const severity = card.getAttribute('data-severity');

    if (filter === 'all') {
      card.style.display = 'block';
    } else if (filter === severity) {
      card.style.display = 'block';
    } else {
      card.style.display = 'none';
    }
  });
}

/* ============ EVENT LISTENERS ============ */
function setupEventListeners(allIssues) {
  const exportBtn = document.getElementById('exportBtn');
  const printBtn = document.getElementById('printBtn');

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      exportIssues(allIssues);
    });
  }

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }
}

function exportIssues(allIssues) {
  let report = "WEB AUDIT PRO - ISSUES REPORT\n";
  report += "=" .repeat(50) + "\n\n";

  Object.keys(allIssues).forEach(category => {
    const issues = allIssues[category];
    if (issues.length === 0) return;

    report += `\n${category.toUpperCase()}\n`;
    report += "-".repeat(50) + "\n";

    issues.forEach((issue, i) => {
      report += `\n${i + 1}. [${issue.severity.toUpperCase()}] ${issue.title}\n`;
      report += `   ${issue.description}\n`;
      if (issue.recommendation) {
        report += `   Fix: ${issue.recommendation}\n`;
      }
    });
  });

  const blob = new Blob([report], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `issues-report-${Date.now()}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

/* ============ HELPERS ============ */
function validateNumber(value, min = 0, max = Infinity) {
  const num = Number(value);
  if (isNaN(num)) return 0;
  return Math.max(min, Math.min(max, num));
}

function sanitizeText(text, maxLength = 500) {
  if (!text) return "";
  return String(text).substring(0, maxLength).replace(/[<>]/g, '');
}

function showNoDataMessage() {
  const container = document.getElementById('issuesContainer');
  if (!container) return;
  
  container.innerHTML = '';
  
  // SECURE: Create DOM elements
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'text-align: center; padding: 60px 20px;';
  
  const title = document.createElement('h2');
  title.textContent = 'No Audit Data Available';
  
  const message = document.createElement('p');
  message.style.cssText = 'color: #888; margin: 20px 0;';
  message.textContent = 'Run an audit from the extension popup first.';
  
  const button = document.createElement('button');
  button.className = 'btn-primary';
  button.textContent = 'Go to Dashboard';
  button.addEventListener('click', () => {
    window.location.href = 'dashboard.html';
  });
  
  wrapper.appendChild(title);
  wrapper.appendChild(message);
  wrapper.appendChild(button);
  
  container.appendChild(wrapper);
}