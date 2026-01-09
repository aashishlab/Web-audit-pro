

# 🔍 Web Audit Pro — Chrome Extension

Web Audit Pro is a lightweight, real-time auditing Chrome extension that analyzes **SEO**, **Accessibility**, **Performance**, and **Security** issues directly inside the browser.  
It reads publicly available DOM elements (similar to Inspect Element) and displays a clean, detailed report in a dashboard.



##  Features

###  SEO Audit
- Title & Meta Description detection  
- Canonical tag validation  
- H1 structure checking  
- Link count + broken link detection  
- OpenGraph tag detection

### Accessibility Audit
- Images without ALT  
- Form inputs without labels  
- Missing viewport meta tag  
- Mobile-friendly check  

###  Performance Audit
- Total load time  
- DOMContentLoaded timing  
- First Paint  
- JS/CSS file count  

###  Security Audit
- HTTPS detection  
- robots.txt indicator  
- sitemap.xml indicator  

###  Dashboard Tools
- Overall score (0–100)  
- Status breakdown (Good / Needs Attention / Critical)  
- Issues summary  
- Timeline graph (history of last 10 audits)  
- Export JSON / CSV  

---

##  Installation (Developer Mode)

1. Clone or download the repository:

```sh
git clone https://github.com/your-username/web-audit-pro.git
````

2. Open Chrome and navigate to:

```
chrome://extensions/
```

3. Enable **Developer Mode** (toggle in top-right)

4. Click **Load Unpacked**

5. Select the project folder:

```
web-audit-pro/
```

6. The extension will appear in your Chrome toolbar. Pin it for quick access.

---

## 🔑 API Key Configuration (Optional – For Gemini AI Suggestions)

AI is optional. The extension works without it.
If you want AI-generated suggestions, follow these steps:

### 1. Create a `config.js` file in the project root:

```js
const GEMINI_API_KEY = "YOUR_API_KEY_HERE";
```



## 🧮 Scoring Method

Web Audit Pro uses a **weighted scoring system**:

| Category      | Weight |
| ------------- | ------ |
| SEO           | 35%    |
| Accessibility | 25%    |
| Security      | 25%    |
| Performance   | 15%    |

---

### 📌 Points Breakdown

#### **SEO (35 points)**

* Meta description → +15
* H1 = exactly 1 → +10
* Title present → +5
* Canonical tag → +5

#### **Accessibility (25 points)**

* All ALT attributes valid → +15
* Viewport tag present → +10

#### **Security (25 points)**

* HTTPS active → +15
* robots.txt found → +5
* sitemap.xml found → +5

#### **Performance (15 points)**

* Load time < 1s → +15
* Load time < 2s → +10
* Load time < 3s → +5

---

## 📊 Score Interpretation

| Score      | Meaning   |
| ---------- | --------- |
| **90–100** | Excellent |
| **70–89**  | Good      |
| **50–69**  | Average   |
| **0–49**   | Poor      |

---

## 📦 Parameters Checked (Summary)

Total of **30 parameters**, including:

### SEO (8)

Title, meta description, canonical, H1, links, external links, broken links, OG tags.

### Accessibility (7)

ALT text, input labels, viewport, mobile-friendly, lang tag, structured data, form issues.

### Performance (5)

Load time, DOM ready time, first paint, script count, stylesheet count.

### Security (4)

HTTPS, robots.txt, sitemap.xml, mixed content (optional).

### Structure/Content (6)

Word count, heading hierarchy, form count, broken inputs, OG tags, URL patterns.

---

## 🔒 Security & Privacy

* Reads only public DOM (same as Inspect Element)
* No access to cookies, passwords, or backend data
* Does NOT send any data to servers — 100% local
* Blocks scanning restricted URLs like `chrome://`, `file://`, bank/login pages
* Sanitizes all text output to prevent XSS

---



## 📜 License

MIT License — free to use, modify, and distribute.


