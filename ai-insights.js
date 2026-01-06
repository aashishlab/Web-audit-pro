// AI Insights JavaScript for Web Audit Pro
// Handles loading audit data, calling Gemini API, and displaying results

document.addEventListener('DOMContentLoaded', function() {
  // DOM Elements
  const generateBtn = document.getElementById('generateBtn');
  const loadingDots = document.getElementById('loadingDots');
  const resultsContainer = document.getElementById('resultsContainer');
  const issuesContainer = document.getElementById('issuesContainer');
  const errorMessage = document.getElementById('errorMessage');
  const errorText = document.getElementById('errorText');
  const retryBtn = document.getElementById('retryBtn');
  const noDataMessage = document.getElementById('noDataMessage');
  
  // Stats elements
  const overallScoreEl = document.getElementById('overallScore');
  const criticalCountEl = document.getElementById('criticalCount');
  const warningCountEl = document.getElementById('warningCount');
  const recommendationCountEl = document.getElementById('recommendationCount');
  const aiGreeting = document.getElementById('aiGreeting');

  // Initialize the page
  initializePage();

  // Event listeners
  generateBtn.addEventListener('click', generateAIInsights);
  retryBtn.addEventListener('click', generateAIInsights);

  /**
   * Initialize the page by loading audit data and setting up stats
   */
  async function initializePage() {
    try {
      // Show loading state while checking for audit data
      generateBtn.disabled = true;
      
      // Load audit data from chrome storage
      const result = await chrome.storage.local.get(['latestAudit']);
      
      if (!result.latestAudit) {
        // No audit data available
        noDataMessage.style.display = 'block';
        generateBtn.style.display = 'none';
        return;
      }
      
      // Data is available, populate stats
      const auditData = result.latestAudit.audit;
      const scores = result.latestAudit.scores || { overall: 0 };
      
      // Update stats
      overallScoreEl.textContent = scores.overall || 0;
      
      // Calculate issue counts based on audit data
      const issueCounts = calculateIssueCounts(auditData);
      criticalCountEl.textContent = issueCounts.critical;
      warningCountEl.textContent = issueCounts.warning;
      recommendationCountEl.textContent = issueCounts.recommendation;
      
      // Enable generate button
      generateBtn.disabled = false;
      noDataMessage.style.display = 'none';
      
    } catch (error) {
      console.error('Error initializing page:', error);
      showError('Failed to load audit data. Please run an audit first.');
    }
  }

  /**
   * Calculate issue counts from audit data
   */
  function calculateIssueCounts(auditData) {
    // This is a simplified calculation - in a real implementation you'd have more complex logic
    let critical = 0;
    let warning = 0;
    let recommendation = 0;
    
    // Critical issues
    if (!auditData.isHTTPS) critical++;
    if (auditData.imagesWithoutAlt > 0) critical++;
    if (!auditData.hasMetaDescription) critical++;
    
    // Warnings
    if (auditData.h1Count !== 1) warning++;
    if (auditData.loadTime > 3000) warning++;
    if (!auditData.hasViewport) warning++;
    
    // Recommendations
    if (!auditData.hasCanonical) recommendation++;
    if (!auditData.hasOgTitle) recommendation++;
    if (!auditData.hasOgDescription) recommendation++;
    
    return { critical, warning, recommendation };
  }

  /**
   * Generate AI insights by calling Gemini API
   */
  async function generateAIInsights() {
    try {
      // Show loading state
      generateBtn.style.display = 'none';
      loadingDots.style.display = 'flex';
      errorMessage.style.display = 'none';
      resultsContainer.style.display = 'none';

      // Load audit data
      const result = await chrome.storage.local.get(['latestAudit']);
      
      if (!result.latestAudit) {
        showError('No audit data available. Please run an audit first.');
        return;
      }

      const auditData = result.latestAudit.audit;
      const scores = result.latestAudit.scores || { overall: 0 };

      // Build prompt for Gemini
      const prompt = buildGeminiPrompt(auditData, scores);

      // Call Gemini API
      const aiResponse = await callGeminiAPI(prompt);

      // Parse and display the response
      displayAIResponse(aiResponse);

    } catch (error) {
      console.error('Error generating AI insights:', error);
      let errorMessageText = error.message || 'Failed to generate AI insights';
      
      // Provide more user-friendly error messages
      if (error.message.includes('API key')) {
        errorMessageText = 'Gemini API key is not configured. ' + 
          'Please update config.js with your API key from Google AI Studio: ' +
          'https://aistudio.google.com/app/apikey';
      } else if (error.message.includes('timeout')) {
        errorMessageText = 'Request timed out. Gemini API took too long to respond. Please try again.';
      } else if (error.message.includes('rate limit')) {
        errorMessageText = 'Rate limit exceeded. Please try again later.';
      }
      
      showError(errorMessageText);
    } finally {
      // Hide loading state
      loadingDots.style.display = 'none';
    }
  }

  /**
   * Build prompt for Gemini API based on audit data
   */
  function buildGeminiPrompt(auditData, scores) {
    return `You are a helpful web development expert. Analyze this website audit and provide recommendations in plain, non-technical English.

Website: ${auditData.title || 'Unknown'}
URL: ${auditData.url || 'Unknown'}
Overall Score: ${scores.overall || 0}/100

AUDIT RESULTS:

SEO:
- Meta Description: ${auditData.hasMetaDescription ? 'Present' : 'Missing'}
- H1 Headings: ${auditData.h1Count || 0} (${auditData.h1Count === 1 ? 'Good' : 'Should have exactly 1'})
- Canonical Link: ${auditData.hasCanonical ? 'Present' : 'Missing'}

Accessibility:
- Images without alt text: ${auditData.imagesWithoutAlt || 0} of ${auditData.totalImages || 0}
- Mobile viewport: ${auditData.hasViewport ? 'Present' : 'Missing'}
- Form labels: ${auditData.inputsWithoutLabels || 0} inputs without labels

Performance:
- Load time: ${auditData.loadTime ? auditData.loadTime + 'ms' : 'N/A'}
- Scripts: ${auditData.scriptsCount || 0}
- Stylesheets: ${auditData.stylesheetsCount || 0}

Security:
- HTTPS: ${auditData.isHTTPS ? 'Yes' : 'No (Critical Issue!)'}

Structure:
- Word count: ${auditData.wordCount || 0}
- Links: ${auditData.totalLinks || 0} (${auditData.brokenLinks || 0} broken)

Social:
- Open Graph Title: ${auditData.hasOgTitle ? 'Present' : 'Missing'}
- Open Graph Description: ${auditData.hasOgDescription ? 'Present' : 'Missing'}
- Open Graph Image: ${auditData.hasOgImage ? 'Present' : 'Missing'}

Please provide:
1. A friendly greeting
2. Group issues into: Critical (must fix), Warnings (should fix), Recommendations (nice to have)
3. For each issue explain:
   - What it means in simple terms (like explaining to a non-developer)
   - Why it matters for their website success
   - Step-by-step how to fix it
4. Be encouraging and positive
5. Prioritize issues by impact

Format with clear sections using these exact headers:
CRITICAL ISSUES
WARNINGS
RECOMMENDATIONS

Keep explanations simple and friendly.`;
  }

  /**
   * Call Gemini API with the provided prompt
   */
  async function callGeminiAPI(prompt) {
    try {
      const apiKey = CONFIG.GEMINI_API_KEY;
      
      // Validate API key
      if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
        throw new Error('Gemini API key is not configured. Please update config.js with your API key from Google AI Studio.');
      }
      
     const url =
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;




      const requestBody = {
        contents: [{
          parts: [{
            text: prompt
          }]
        }]
      };

      // Set timeout for API request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // Handle different types of errors
        if (response.status === 400) {
          throw new Error('Bad request - check your API key and request format');
        } else if (response.status === 401) {
          throw new Error('Unauthorized - invalid API key. Please check your Gemini API key in config.js');
        } else if (response.status === 403) {
          throw new Error('API key rejected - check your Google AI Studio account');
        } else if (response.status === 429) {
          throw new Error('Rate limit exceeded - please try again later');
        } else if (response.status === 500) {
          throw new Error('Gemini API server error - please try again later');
        } else {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorData.error?.message || ''}`);
        }
      }

      const data = await response.json();
      
      // Validate response structure
      if (!data || !data.candidates || !Array.isArray(data.candidates) || data.candidates.length === 0) {
        throw new Error('Invalid response: no candidates returned from Gemini API');
      }
      
      const candidate = data.candidates[0];
      if (!candidate.content || !candidate.content.parts || !Array.isArray(candidate.content.parts) || candidate.content.parts.length === 0) {
        throw new Error('Invalid response: no content parts returned from Gemini API');
      }
      
      const part = candidate.content.parts[0];
      if (typeof part.text !== 'string') {
        throw new Error('Invalid response: text content not found in API response');
      }

      return part.text;
    } catch (error) {
      // Handle network errors and other exceptions
      if (error.name === 'AbortError') {
        throw new Error('Request timed out - Gemini API took too long to respond');
      }
      throw error;
    }
  }

  /**
   * Display AI response in the UI
   */
  function displayAIResponse(responseText) {
    try {
      // Parse the response into sections
      const sections = parseResponseIntoSections(responseText);
      
      // Clear previous results
      issuesContainer.innerHTML = '';
      
      // Display greeting if found
      if (sections.greeting) {
        aiGreeting.textContent = sections.greeting;
      }
      
      // Display each section
      if (sections.criticalIssues && sections.criticalIssues.length > 0) {
        createSectionElement('critical', '🔴 CRITICAL ISSUES', 'Must Fix Now', sections.criticalIssues);
      }
      
      if (sections.warnings && sections.warnings.length > 0) {
        createSectionElement('warning', '⚠️ WARNINGS', 'Should Fix Soon', sections.warnings);
      }
      
      if (sections.recommendations && sections.recommendations.length > 0) {
        createSectionElement('recommendation', '💡 RECOMMENDATIONS', 'Nice to Have', sections.recommendations);
      }
      
      // Show results container
      resultsContainer.style.display = 'block';
      
    } catch (error) {
      console.error('Error parsing AI response:', error);
      showError('Error parsing AI response: ' + error.message);
    }
  }

  /**
   * Parse the AI response into structured sections
   */
  function parseResponseIntoSections(responseText) {
    const sections = {
      greeting: '',
      criticalIssues: [],
      warnings: [],
      recommendations: []
    };
    
    // Simple parsing - in a real implementation you'd want more robust parsing
    const lines = responseText.split('\n');
    let currentSection = null;
    let currentIssue = null;
    let buffer = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.includes('CRITICAL ISSUES') || line.includes('Critical Issues') || line.includes('CRITICAL')) {
        currentSection = 'critical';
        continue;
      } else if (line.includes('WARNINGS') || line.includes('Warnings') || line.includes('WARNING')) {
        currentSection = 'warning';
        continue;
      } else if (line.includes('RECOMMENDATIONS') || line.includes('Recommendations') || line.includes('RECOMMENDATION')) {
        currentSection = 'recommendation';
        continue;
      } else if (line.includes('1.')) {
        // Start of a new issue
        if (currentIssue) {
          // Save previous issue
          if (currentSection === 'critical') sections.criticalIssues.push(currentIssue);
          else if (currentSection === 'warning') sections.warnings.push(currentIssue);
          else if (currentSection === 'recommendation') sections.recommendations.push(currentIssue);
        }
        
        currentIssue = {
          title: line.replace('1.', '').replace('2.', '').replace('3.', '').replace(/^\d+\.\s*/, '').trim(),
          explanation: '',
          whyMatters: '',
          howToFix: '',
          priority: 1
        };
        
        // Try to extract priority number
        const match = line.match(/^(\d+)\.\s*/);
        if (match) {
          currentIssue.priority = parseInt(match[1]);
        }
      } else if (currentIssue) {
        // Add content to current issue
        if (line.toLowerCase().includes('what it means') || line.toLowerCase().includes('explanation') || line.toLowerCase().includes('what this means')) {
          // Next lines are explanation
          let explanation = '';
          i++; // Move to next line
          while (i < lines.length && lines[i].trim() !== '' && !lines[i].includes('Why') && !lines[i].includes('How')) {
            explanation += lines[i].trim() + ' ';
            i++;
          }
          i--; // Adjust for the extra increment
          currentIssue.explanation = explanation.trim();
        } else if (line.toLowerCase().includes('why it matters') || line.toLowerCase().includes('why this matters')) {
          // Next lines are why it matters
          let whyMatters = '';
          i++; // Move to next line
          while (i < lines.length && lines[i].trim() !== '' && !lines[i].includes('How')) {
            whyMatters += lines[i].trim() + ' ';
            i++;
          }
          i--; // Adjust for the extra increment
          currentIssue.whyMatters = whyMatters.trim();
        } else if (line.toLowerCase().includes('how to fix') || line.toLowerCase().includes('how to resolve')) {
          // Next lines are how to fix
          let howToFix = '';
          i++; // Move to next line
          while (i < lines.length && lines[i].trim() !== '' && !lines[i].includes('1.')) {
            howToFix += lines[i].trim() + ' ';
            i++;
          }
          i--; // Adjust for the extra increment
          currentIssue.howToFix = howToFix.trim();
        } else if (line === '') {
          // End of issue, save it
          if (currentIssue.title) {
            if (currentSection === 'critical') sections.criticalIssues.push(currentIssue);
            else if (currentSection === 'warning') sections.warnings.push(currentIssue);
            else if (currentSection === 'recommendation') sections.recommendations.push(currentIssue);
          }
          currentIssue = null;
        } else {
          // Add to current issue as needed
          if (currentIssue && !currentIssue.explanation && !line.toLowerCase().includes('why') && !line.toLowerCase().includes('how')) {
            if (!currentIssue.explanation) {
              currentIssue.explanation = line;
            }
          }
        }
      } else if (!sections.greeting && !line.includes('CRITICAL') && !line.includes('WARNING') && !line.includes('RECOMMENDATION')) {
        // Likely part of greeting
        if (sections.greeting) {
          sections.greeting += ' ' + line;
        } else {
          sections.greeting = line;
        }
      }
    }
    
    // Add the last issue if it exists
    if (currentIssue && currentSection) {
      if (currentSection === 'critical') sections.criticalIssues.push(currentIssue);
      else if (currentSection === 'warning') sections.warnings.push(currentIssue);
      else if (currentSection === 'recommendation') sections.recommendations.push(currentIssue);
    }
    
    // Sort issues by priority
    sections.criticalIssues.sort((a, b) => a.priority - b.priority);
    sections.warnings.sort((a, b) => a.priority - b.priority);
    sections.recommendations.sort((a, b) => a.priority - b.priority);
    
    return sections;
  }

  /**
   * Create and display a section with issues
   */
  function createSectionElement(sectionType, title, subtitle, issues) {
    if (issues.length === 0) return;
    
    const sectionDiv = document.createElement('div');
    sectionDiv.className = 'issue-section';
    
    const headerDiv = document.createElement('div');
    headerDiv.className = 'section-header';
    
    const iconSpan = document.createElement('span');
    iconSpan.className = 'section-icon';
    iconSpan.textContent = getSectionIcon(sectionType);
    
    const titleH3 = document.createElement('h3');
    titleH3.className = 'section-title';
    titleH3.textContent = `${title} (${issues.length})`;
    
    headerDiv.appendChild(iconSpan);
    headerDiv.appendChild(titleH3);
    
    const issuesList = document.createElement('div');
    issuesList.className = 'issues-list';
    
    issues.forEach((issue, index) => {
      const issueCard = createIssueCard(issue, sectionType, index + 1);
      issuesList.appendChild(issueCard);
    });
    
    sectionDiv.appendChild(headerDiv);
    sectionDiv.appendChild(issuesList);
    
    issuesContainer.appendChild(sectionDiv);
  }

  /**
   * Get the icon for a section type
   */
  function getSectionIcon(sectionType) {
    switch(sectionType) {
      case 'critical': return '🔴';
      case 'warning': return '⚠️';
      case 'recommendation': return '💡';
      default: return 'ℹ️';
    }
  }

  /**
   * Create an issue card element
   */
  function createIssueCard(issue, sectionType, priority) {
    const card = document.createElement('div');
    card.className = `issue-card ${sectionType}`;
    
    const headerDiv = document.createElement('div');
    headerDiv.className = 'issue-header';
    
    const titleDiv = document.createElement('div');
    titleDiv.className = 'issue-title';
    titleDiv.textContent = issue.title || `Issue ${priority}`;
    
    const prioritySpan = document.createElement('span');
    prioritySpan.className = 'issue-priority';
    prioritySpan.textContent = priority;
    
    const severitySpan = document.createElement('span');
    severitySpan.className = `issue-severity ${sectionType}`;
    severitySpan.textContent = sectionType.charAt(0).toUpperCase() + sectionType.slice(1);
    
    headerDiv.appendChild(titleDiv);
    headerDiv.appendChild(prioritySpan);
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'issue-content';
    
    // Add explanation if exists
    if (issue.explanation) {
      const explanationDiv = document.createElement('div');
      explanationDiv.className = 'issue-explanation';
      
      const h4 = document.createElement('h4');
      h4.textContent = 'Explanation';
      
      const p = document.createElement('p');
      p.textContent = issue.explanation;
      
      explanationDiv.appendChild(h4);
      explanationDiv.appendChild(p);
      contentDiv.appendChild(explanationDiv);
    }
    
    // Add why it matters if exists
    if (issue.whyMatters) {
      const whyMattersDiv = document.createElement('div');
      whyMattersDiv.className = 'issue-why-matters';
      
      const h4 = document.createElement('h4');
      h4.textContent = 'Why It Matters';
      
      const p = document.createElement('p');
      p.textContent = issue.whyMatters;
      
      whyMattersDiv.appendChild(h4);
      whyMattersDiv.appendChild(p);
      contentDiv.appendChild(whyMattersDiv);
    }
    
    // Add how to fix if exists
    if (issue.howToFix) {
      const howToFixDiv = document.createElement('div');
      howToFixDiv.className = 'issue-how-to-fix';
      
      const h4 = document.createElement('h4');
      h4.textContent = 'How to Fix';
      
      const p = document.createElement('p');
      p.textContent = issue.howToFix;
      
      howToFixDiv.appendChild(h4);
      howToFixDiv.appendChild(p);
      contentDiv.appendChild(howToFixDiv);
    }
    
    card.appendChild(headerDiv);
    card.appendChild(severitySpan);
    card.appendChild(contentDiv);
    
    return card;
  }

  /**
   * Show error message
   */
  function showError(message) {
    errorText.textContent = message;
    errorMessage.style.display = 'block';
    loadingDots.style.display = 'none';
    generateBtn.style.display = 'block';
  }

  // For development/testing: Add a function to test the API call with sample data
  window.testGeminiAPI = async function() {
    try {
      // This is just for testing - in a real implementation you'd have actual audit data
      const samplePrompt = `You are a helpful web development expert. Analyze this website audit and provide recommendations in plain, non-technical English.

Website: Sample Test Site
URL: https://example.com
Overall Score: 75/100

AUDIT RESULTS:

SEO:
- Meta Description: Missing
- H1 Headings: 0 (Should have exactly 1)
- Canonical Link: Missing

Accessibility:
- Images without alt text: 5 of 8
- Mobile viewport: Missing
- Form labels: 3 inputs without labels

Performance:
- Load time: 4500ms
- Scripts: 12
- Stylesheets: 3

Security:
- HTTPS: No (Critical Issue!)

Structure:
- Word count: 150
- Links: 10 (2 broken)

Social:
- Open Graph Title: Missing
- Open Graph Description: Missing
- Open Graph Image: Missing

Please provide:
1. A friendly greeting
2. Group issues into: Critical (must fix), Warnings (should fix), Recommendations (nice to have)
3. For each issue explain:
   - What it means in simple terms (like explaining to a non-developer)
   - Why it matters for their website success
   - Step-by-step how to fix it
4. Be encouraging and positive
5. Prioritize issues by impact

Format with clear sections using these exact headers:
CRITICAL ISSUES
WARNINGS
RECOMMENDATIONS

Keep explanations simple and friendly.`;
      
      const response = await callGeminiAPI(samplePrompt);
      console.log('Test API response:', response);
      return response;
    } catch (error) {
      console.error('Test API call failed:', error);
      throw error;
    }
  };
});

// AI Insights JavaScript for Web Audit Pro
// Handles loading audit data, calling Gemini API, and displaying results

// document.addEventListener("DOMContentLoaded", function () {
//   // DOM Elements
//   const generateBtn = document.getElementById("generateBtn");
//   const loadingDots = document.getElementById("loadingDots");
//   const resultsContainer = document.getElementById("resultsContainer");
//   const issuesContainer = document.getElementById("issuesContainer");
//   const errorMessage = document.getElementById("errorMessage");
//   const errorText = document.getElementById("errorText");
//   const retryBtn = document.getElementById("retryBtn");
//   const noDataMessage = document.getElementById("noDataMessage");

//   const overallScoreEl = document.getElementById("overallScore");
//   const criticalCountEl = document.getElementById("criticalCount");
//   const warningCountEl = document.getElementById("warningCount");
//   const recommendationCountEl = document.getElementById("recommendationCount");
//   const aiGreeting = document.getElementById("aiGreeting");

//   initializePage();

//   generateBtn.addEventListener("click", generateAIInsights);
//   retryBtn.addEventListener("click", generateAIInsights);

//   // ---------------- INITIALIZE ----------------

//   async function initializePage() {
//     try {
//       generateBtn.disabled = true;

//       const result = await chrome.storage.local.get(["latestAudit"]);

//       if (!result.latestAudit) {
//         noDataMessage.style.display = "block";
//         generateBtn.style.display = "none";
//         return;
//       }

//       const auditData = result.latestAudit.audit;
//       const scores = result.latestAudit.scores || { overall: 0 };

//       overallScoreEl.textContent = scores.overall || 0;

//       const counts = calculateIssueCounts(auditData);
//       criticalCountEl.textContent = counts.critical;
//       warningCountEl.textContent = counts.warning;
//       recommendationCountEl.textContent = counts.recommendation;

//       generateBtn.disabled = false;
//       noDataMessage.style.display = "none";
//     } catch (error) {
//       console.error("Initialization error:", error);
//       showError("Failed to load audit data. Please run an audit first.");
//     }
//   }

//   function calculateIssueCounts(auditData) {
//     let critical = 0,
//       warning = 0,
//       recommendation = 0;

//     if (!auditData.isHTTPS) critical++;
//     if (auditData.imagesWithoutAlt > 0) critical++;
//     if (!auditData.hasMetaDescription) critical++;

//     if (auditData.h1Count !== 1) warning++;
//     if (auditData.loadTime > 3000) warning++;
//     if (!auditData.hasViewport) warning++;

//     if (!auditData.hasCanonical) recommendation++;
//     if (!auditData.hasOgTitle) recommendation++;
//     if (!auditData.hasOgDescription) recommendation++;

//     return { critical, warning, recommendation };
//   }

//   // ---------------- AI INSIGHTS ----------------

//   async function generateAIInsights() {
//     try {
//       generateBtn.style.display = "none";
//       loadingDots.style.display = "flex";
//       errorMessage.style.display = "none";
//       resultsContainer.style.display = "none";

//       const result = await chrome.storage.local.get(["latestAudit"]);
//       if (!result.latestAudit) {
//         showError("No audit data found.");
//         return;
//       }

//       const auditData = result.latestAudit.audit;
//       const scores = result.latestAudit.scores || { overall: 0 };

//       const prompt = buildGeminiPrompt(auditData, scores);
//       const aiResponse = await callGeminiAPI(prompt);

//       displayAIResponse(aiResponse);
//     } catch (error) {
//       console.error("AI Insight Error:", error);
//       showError(error.message || "Failed to generate AI insights.");
//     } finally {
//       loadingDots.style.display = "none";
//     }
//   }

//   function buildGeminiPrompt(auditData, scores) {
//     return `
// You are a helpful web development expert.

// Website: ${auditData.title || "Unknown"}
// URL: ${auditData.url || "Unknown"}
// Overall Score: ${scores.overall || 0}/100

// SEO:
// - Meta Description: ${auditData.hasMetaDescription ? "Present" : "Missing"}
// - H1 Count: ${auditData.h1Count}

// Accessibility:
// - Images without alt: ${auditData.imagesWithoutAlt}

// Performance:
// - Load Time: ${auditData.loadTime}ms

// Security:
// - HTTPS: ${auditData.isHTTPS ? "Yes" : "No"}

// Provide feedback grouped as:
// CRITICAL ISSUES
// WARNINGS
// RECOMMENDATIONS
// `;
//   }

//   // ---------------- GEMINI API ----------------

//   async function callGeminiAPI(prompt) {
//     const apiKey = CONFIG.GEMINI_API_KEY;

//     if (!apiKey || apiKey === "YOUR_API_KEY_HERE") {
//       throw new Error(
//         "Gemini API key not configured. Add it in config.js"
//       );
//     }

//    const url =
//   `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;


//     const controller = new AbortController();
//     const timeoutId = setTimeout(() => controller.abort(), 30000);

//     let response;

//     try {
//       response = await fetch(url, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           contents: [{ parts: [{ text: prompt }] }]
//         }),
//         signal: controller.signal
//       });
//     } catch (err) {
//       if (err.name === "AbortError") {
//         throw new Error("Request timed out. Try again.");
//       }
//       throw new Error("Network error while calling Gemini API.");
//     } finally {
//       clearTimeout(timeoutId);
//     }

//     if (!response.ok) {
//       let message = "";

//       try {
//         const errorData = await response.json();
//         message = errorData.error?.message || "";
//       } catch {}

//       throw new Error(
//         `Gemini API Error: ${response.status} ${response.statusText}. ${message}`
//       );
//     }

//     const data = await response.json();

//     if (!data?.candidates?.length) {
//       throw new Error("Invalid response from Gemini API.");
//     }

//     return data.candidates[0].content.parts[0].text;
//   }

//   // ---------------- UI ----------------

//   function displayAIResponse(text) {
//     issuesContainer.innerHTML = "";
//     aiGreeting.textContent = "Here are your AI-powered insights 👇";
//     resultsContainer.style.display = "block";
//     issuesContainer.textContent = text;
//   }

//   function showError(message) {
//     errorText.textContent = message;
//     errorMessage.style.display = "block";
//     generateBtn.style.display = "block";
//   }
// });
