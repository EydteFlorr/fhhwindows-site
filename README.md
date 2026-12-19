# FHHWindows — Official Website Starter

A polished, responsive, bilingual company website and browser-based product lab for **FHHWindows**, an independent software and operating-systems studio based in Shanghai.

## 1. Run it on Windows 11

This is a static website. You do **not** need Python, Flask, Node.js, a database, or a package manager.

1. Extract `FHHWindows_Website.zip` to a folder such as `Desktop\FHHWindows_Website`.
2. Open the folder in File Explorer.
3. Double-click `index.html` to preview it in Edge or Chrome.
4. For a better development workflow, open the folder in PyCharm or VS Code and use a local static server / Live Server extension. A simple Python server also works if Python is already installed:

   ```powershell
   cd $HOME\Desktop\FHHWindows_Website
   python -m http.server 8000
   ```

   Then open `http://localhost:8000`.

## 2. What's included

- Responsive company homepage with Products, Company, Updates, and Contact sections.
- English / Chinese language toggle.
- FHH Lab with four interactive browser demos:
  - **FHH Desktop** — simulated desktop, start menu, and sample windows.
  - **FHH Notes** — local text editor; draft is saved in this browser's local storage.
  - **FHH Calc** — working four-operation calculator.
  - **FHH Terminal** — allow-listed command simulator (`help`, `about`, `date`, `whoami`, `ls`, `status`, `echo`, `clear`).
- No external runtime dependencies. Google Fonts are optional; the site falls back to system fonts if unavailable.

## 3. Important before publishing

This is a front-end showcase, not a registered company profile or a production SaaS platform. Update these items before presenting it as a real company website:

- Replace `hello@fhhwindows.example` with a mailbox you control.
- Confirm the company name, address, legal entity, and product descriptions are accurate.
- Add a real privacy notice and terms if you collect personal information or accept user accounts.
- Add a real backend only when you need accounts, uploads, shared data, payments, or server-side APIs.
- Do not describe FHH OS as an installable operating system. The current desktop is a safe visual simulation inside the browser.

## 4. Deploy free with GitHub Pages

1. Create / sign in to a GitHub account.
2. Create a new public repository, for example `fhhwindows-site`.
3. Upload the **contents** of this folder (so `index.html` is at the repository root).
4. Open repository **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Choose branch `main` and folder `/ (root)`, then save.
7. Wait for the deployment and open the URL shown in the Pages section.

Official guide: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

## 5. Alternative: Cloudflare Pages

1. Create / sign in to Cloudflare and connect your GitHub account.
2. In **Workers & Pages**, create a Pages project and import `fhhwindows-site`.
3. For this plain static site, use build command `exit 0` (or leave it empty if the interface permits) and set the output directory to `/` / repository root as requested by the dashboard.
4. Deploy. Cloudflare provides a `*.pages.dev` address.
5. For a custom domain, open the Pages project → **Custom domains** → **Set up a custom domain** and follow the DNS instructions.

Official guides:
- https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
- https://developers.cloudflare.com/pages/configuration/custom-domains/

## 6. Domain name and China hosting notes

A domain name (for example, `fhhwindows.com`) is purchased separately from website hosting. Check availability and trademark conflicts before buying; this project does not reserve a domain for you.

If you choose a server located in mainland China, ICP filing / licensing requirements may apply before the website is made publicly accessible. Confirm the applicable requirements with the hosting provider and the relevant authorities before launch. Hosting outside mainland China follows a different setup and may have different performance and compliance considerations for visitors in China.

## 7. Project structure

```text
FHHWindows_Website/
├── index.html
├── README.md
└── assets/
    ├── app.js
    └── styles.css
```

## 8. Customization pointers

- Text, page structure, and contact email: `index.html`
- Colors, layout, typography, and responsive behavior: `assets/styles.css` (`:root` variables are near the top)
- Language strings and interactive demos: `assets/app.js`

## 9. Known limitations

- The terminal is a simulator and does not execute operating-system commands.
- The desktop is a browser UI concept, not a bootable OS or virtual machine.
- Notes are stored only in the current browser profile on the current device; they are not synced to other visitors.
- No visitor analytics, user accounts, server-side database, or contact-form delivery is configured.
