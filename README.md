# Javagar Prasath B — Personal Portfolio

Minimal, interactive 3D project directory hosted on GitHub Pages at **[java-idl.github.io](https://java-idl.github.io)**.

Built with vanilla HTML, CSS, and JavaScript — no frontend framework or bundler required.

## Highlights

- **Interactive 3D Sphere Stage:** Custom canvas/sphere engine (`sphere-engine.js`) rendering project nodes with keyboard navigation and pause/resume controls.
- **Searchable List View:** Toggleable directory (`Shift+L`), instant search (`/`), alphabetical jump (`A–Z`), and tag filtering.
- **Embedded Live Previews:** Supports direct links and sandboxed embeds for live browser demos.
- **Static & Zero-Backend:** Runs entirely as static files via GitHub Pages with no tracking or server-side storage.

## Featured Security Projects

- **[DevSecOps Pipeline & IaC Security](https://github.com/Java-Idl/javagar-devsecops)** — Shift-left SAST/IaC gates (`Bandit`, `Semgrep`, `Checkov`), `Trivy` container scanning, AWS CodeBuild/ECR, and Falco runtime rules.
- **[Universal OMM — WebHID](https://github.com/Java-Idl/universal-omm-webhid)** — Reverse-engineered Logitech HID++ 2.0 protocol with a browser-native WebHID controller and live packet sniffer.
- **[Digispark RC — VAPT Lab](https://github.com/Java-Idl/digispark_rc)** — Controlled academic lab simulation of USB peripheral staging, persistence, and HTTP exfiltration.
- **[Nessus Parser & Grafana Dashboard](https://github.com/Java-Idl/grafana_vadash)** — Docker Compose pipeline ingesting Nessus CSV exports into PostgreSQL with Grafana dashboards.

## Repository Structure

```text
java-idl.github.io/
├── index.html          # Page shell, metadata & inline project catalog
├── styles.css          # Minimal dark matte theme & layout
├── app.js              # UI state, list/search view & controls
├── sphere-engine.js    # Interactive 3D sphere rendering engine
├── fonts/              # Local webfonts
├── pub/                # Static icons & assets
├── scripts/            # Helper scripts
└── .github/            # GitHub Actions workflows
```

## Local Preview

```bash
git clone https://github.com/Java-Idl/java-idl.github.io.git
cd java-idl.github.io
python -m http.server 8000
# Open http://localhost:8000
```

## Links

- Website: [java-idl.github.io](https://java-idl.github.io)
- GitHub: [github.com/Java-Idl](https://github.com/Java-Idl)
- LinkedIn: [linkedin.com/in/javagar-prasath](https://www.linkedin.com/in/javagar-prasath)
