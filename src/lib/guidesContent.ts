export interface SetupGuideSection {
  id: string;
  title: string;
  summary: string;
  filename: string;
  markdown: string;
}

export const SETUP_GUIDES: SetupGuideSection[] = [
  {
    id: 'firebase-auth',
    title: 'Firebase Authentication Setup',
    summary: 'Restrict admin access strictly to shoppingwithshila@gmail.com with verified Google Sign-In and Firestore rules.',
    filename: '01_Firebase_Authentication_Setup.md',
    markdown: `# Firebase Authentication & Firestore Setup — Shopping With Shila

## 1. Configured Project
- **Authorized Admin Email:** \`shoppingwithshila@gmail.com\`
- **Authentication Provider:** Google Sign-In only (no password login, no public registration, no guest access).
- **Database:** Cloud Firestore with hardened security rules (\`firestore.rules\`).

## 2. Verify Google Provider in Firebase Console
1. Open [Firebase Console](https://console.firebase.google.com/) and select your project.
2. Go to **Authentication → Sign-in method**.
3. Confirm **Google** is **Enabled**.
4. Ensure **Email/Password**, **Anonymous**, and other providers remain **Disabled**.
5. Under **Authentication → Settings → Authorized domains**, verify your deployed app domain is listed.

## 3. Security Rules Enforcement
Blogger XML cannot enforce server-side authentication on its own. Every admin write in this app is enforced by **Firestore Security Rules** on Google's servers:

\`\`\`javascript
function isVerifiedAdmin() {
  return request.auth != null
    && request.auth.token.email_verified == true
    && request.auth.token.email == 'shoppingwithshila@gmail.com';
}
\`\`\`

Even if someone modifies frontend JavaScript, Firestore rejects all writes unless Google confirms both the exact email address and \`email_verified == true\`.

## 4. Before Sharing Broadly
Review \`firestore.rules\` in the repository root and keep \`firebase-applet-config.json\` synchronized with your Firebase project. Never store OAuth access tokens in \`localStorage\`.
`,
  },
  {
    id: 'blogger-api',
    title: 'Blogger API v3 Integration',
    summary: 'Connect your Google Blogger account via OAuth to publish, edit, sync, and delete product posts.',
    filename: '02_Blogger_API_v3_Integration.md',
    markdown: `# Blogger API v3 Integration — Shopping With Shila

## 1. Scope & Token Handling
- **OAuth Scope:** \`https://www.googleapis.com/auth/blogger\`
- **Token Storage:** Kept strictly in React / JS **memory only** — never persisted in \`localStorage\` or \`sessionStorage\`.
- When you sign out or reload the page, click **Sign in with Google** in the Admin Dashboard to receive a fresh Blogger access token.

## 2. Enable Blogger API v3 in Google Cloud Console
1. Open Google Cloud Console for your Firebase project.
2. Navigate to **APIs & Services → Library**.
3. Search for **Blogger API v3** and confirm it is **Enabled**.
4. Verify your OAuth consent screen lists \`https://www.googleapis.com/auth/blogger\`.

## 3. Sync Workflow Inside the Admin Dashboard
1. Open **Admin → Blogger Sync**.
2. Click **Load My Blogs** to fetch your Blogger blogs from \`GET /blogger/v3/users/self/blogs\`.
3. Select your Shopping With Shila blog and click **Save Blog Link**.
4. Every product created or edited in the dashboard can be published directly as a Blogger post (\`POST /blogs/{blogId}/posts\`) with structured HTML, gallery images, specifications, Daraz affiliate button (\`rel="sponsored nofollow noopener"\`), and Product JSON-LD.
5. Existing Blogger posts can be imported into the dashboard or deleted (with an explicit confirmation dialog).
`,
  },
  {
    id: 'daraz-affiliate',
    title: 'Daraz Affiliate Integration',
    summary: 'Keep authentic Daraz Bangladesh affiliate tracking links compliant with rel="sponsored nofollow noopener".',
    filename: '03_Daraz_Affiliate_Integration.md',
    markdown: `# Daraz Bangladesh Affiliate Integration

## 1. Link Requirements
- Always paste the **full generated Daraz Bangladesh affiliate link** (HTTPS only, e.g., from Daraz Affiliate Program dashboard).
- Never replace affiliate URLs with plain Daraz product URLs.
- Every **Buy Now** button opens in a new tab with:
  \`\`\`html
  target="_blank" rel="sponsored nofollow noopener"
  \`\`\`

## 2. Disclosure & Transparency
- An affiliate disclosure statement is displayed on both the storefront footer/catalog and inside every published Blogger product post.
- Never fabricate prices, stock status, star ratings, or customer reviews. When a price changes frequently on Daraz, set the discounted price to \`0\` so the card displays **"Check price on Daraz"**.

## 3. Managing Links
Use **Admin → Affiliate Links** to audit every product URL, verify HTTPS status, check whether the hostname matches Daraz Bangladesh, and update broken or expired campaign links quickly.
`,
  },
  {
    id: 'seo-guide',
    title: 'SEO & Search Console Setup',
    summary: 'Configure sitemaps, robots tags, canonical URLs, Open Graph cards, and clean Product JSON-LD.',
    filename: '04_SEO_Configuration_Guide.md',
    markdown: `# SEO & Google Search Console Configuration

## 1. Built-In Technical SEO
- Dynamic \`<title>\` and \`<meta name="description">\` per homepage, category label, post, and static page.
- Automatic canonical URLs (\`<link rel="canonical">\`).
- Open Graph & Twitter Card metadata for Facebook, WhatsApp, and X sharing.
- Clean **Organization**, **WebSite**, and **Product** JSON-LD structured data with **zero fake ratings or reviews**.
- Image \`ALT\` text and \`loading="lazy"\` on product imagery.

## 2. Blogger Settings Checklist
1. Open **Blogger → Settings → Meta tags** and enable **Search description**.
2. Open **Blogger → Settings → Crawlers and indexing** and enable **Custom robots.txt**:
   \`\`\`
   User-agent: *
   Disallow: /search
   Allow: /
   Sitemap: https://YOUR-BLOG-DOMAIN/sitemap.xml
   \`\`\`
3. Submit \`sitemap.xml\` in [Google Search Console](https://search.google.com/search-console).
`,
  },
  {
    id: 'install-guide',
    title: 'Complete Installation Guide',
    summary: 'Step-by-step instructions to upload Shopping_With_Shila_Premium_Theme.xml to Blogger and launch.',
    filename: '05_Complete_Installation_Guide.md',
    markdown: `# Complete Installation Guide — Shopping With Shila

## Step 1: Upload Logo Image
1. Open **Blogger** and create a draft post or page.
2. Upload your **Shopping With Shila** logo image and copy its direct \`https://\` Blogger image URL.
3. Paste that URL into **Admin → SEO & Settings → Logo URL** and regenerate the XML theme so your Blogger header, hero card, and Open Graph image load cleanly on Blogger.

## Step 2: Download & Validate the XML Theme
1. Open **Blogger Theme & Guides** in this app.
2. Confirm the validator reports **Valid Blogger XML (0 errors)**.
3. Click **Download Shopping_With_Shila_Premium_Theme.xml**.

## Step 3: Install on Blogger
**Method A (Upload XML):**
1. Go to **Blogger → Theme**.
2. Click the dropdown arrow beside **Customize → Back up** to save your current theme.
3. Click **Restore → Upload** and select \`Shopping_With_Shila_Premium_Theme.xml\`.

**Method B (Direct Edit HTML):**
1. Go to **Blogger → Theme → Customize dropdown → Edit HTML**.
2. Select all existing text and replace it with the copied contents of \`Shopping_With_Shila_Premium_Theme.xml\`.
3. Click the **Save** icon. If Blogger shows any line note, it highlights the exact line immediately.

## Step 4: Configure Pages, Labels & Publishing
1. Create static Blogger pages: *About Us*, *Affiliate Disclosure*, *Privacy Policy*, and *Contact*.
2. Add them to the **Footer Pages** (\`PageList1\`) widget in **Blogger → Layout**.
3. Publish products directly from **Admin → Products** (with Blogger Sync enabled) using consistent category labels:
   - Women's Fashion
   - Men's Fashion
   - Electronics
   - Beauty & Personal Care
   - Home & Living
   - Baby & Kids
   - Pet Supplies
   - Flash Deals / Trending Products / Best Selling / New Arrivals
`,
  },
];
