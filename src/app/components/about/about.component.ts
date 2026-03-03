import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  standalone: true,
  template: `
    <section class="about-page page-enter">
      <div class="container">
        <!-- Header -->
        <div class="page-header">
          <h1 class="page-title">About</h1>
        </div>

        <!-- Empty card -->
        <div class="about-card-grid">
          <div class="about-card">
            <div class="card-glow"></div>
            <div class="card-inner">
              <!-- Decorative corner marks -->
              <span class="corner top-left"></span>
              <span class="corner top-right"></span>
              <span class="corner bottom-left"></span>
              <span class="corner bottom-right"></span>

              <!-- Empty state content -->
              <div class="empty-state">
                <div class="empty-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <line x1="9" y1="9" x2="15" y2="9"/>
                    <line x1="9" y1="12" x2="15" y2="12"/>
                    <line x1="9" y1="15" x2="11" y2="15"/>
                  </svg>
                </div>
                <h2 class="empty-title">Content Coming Soon</h2>
                <p class="empty-sub">This card is waiting for your content.</p>
                <div class="empty-divider">
                  <span></span>
                  <span class="dot-mid">◆</span>
                  <span></span>
                </div>
                <p class="empty-hint">Add your information here — team bios, app details, credits, or anything else you'd like to share with your readers.</p>
              </div>
            </div>
          </div>

          <!-- App info card -->
          <div class="info-card">
            <div class="info-item">
              <span class="info-label">Data Source</span>
              <a href="https://www.animenewsnetwork.com" target="_blank" rel="noopener" class="info-value link">
                Anime News Network
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
              </a>
            </div>
            <div class="info-item">
              <span class="info-label">Framework</span>
              <span class="info-value">Angular 17 (Standalone)</span>
            </div>
            <div class="info-item">
              <span class="info-label">Type</span>
              <span class="info-value">Progressive Web App</span>
            </div>
            <div class="info-item">
              <span class="info-label">Features</span>
              <span class="info-value">Offline support · Installable · Responsive</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .about-page { padding: 40px 0 80px; }

    .page-header { margin-bottom: 36px; }

    .page-eyebrow {
      font-family: var(--font-display);
      font-size: 12px;
      letter-spacing: 0.2em;
      color: var(--accent);
      text-transform: uppercase;
      margin-bottom: 4px;
    }

    .page-title {
      font-family: var(--font-display);
      font-size: clamp(28px, 5vw, 44px);
      font-weight: 700;
      background: linear-gradient(135deg, #fff 40%, var(--accent-light));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .about-card-grid {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 24px;
      align-items: start;
    }

    /* Main empty card */
    .about-card {
      position: relative;
      border-radius: 20px;
      overflow: hidden;
      background: var(--bg-card);
      border: 1px solid var(--border);
      min-height: 380px;
    }

    .card-glow {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse at 50% 0%, rgba(230,57,70,0.06) 0%, transparent 70%);
      pointer-events: none;
    }

    .card-inner {
      position: relative;
      padding: 48px 40px;
      height: 100%;
      min-height: 380px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Corner decorations */
    .corner {
      position: absolute;
      width: 20px;
      height: 20px;
      border-color: var(--border-accent);
      border-style: solid;
    }

    .top-left { top: 16px; left: 16px; border-width: 2px 0 0 2px; border-radius: 2px 0 0 0; }
    .top-right { top: 16px; right: 16px; border-width: 2px 2px 0 0; border-radius: 0 2px 0 0; }
    .bottom-left { bottom: 16px; left: 16px; border-width: 0 0 2px 2px; border-radius: 0 0 0 2px; }
    .bottom-right { bottom: 16px; right: 16px; border-width: 0 2px 2px 0; border-radius: 0 0 2px 0; }

    /* Empty state */
    .empty-state {
      text-align: center;
      max-width: 360px;
    }

    .empty-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: rgba(230,57,70,0.08);
      border: 1px solid var(--border-accent);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 24px;
      color: var(--accent);
    }

    .empty-title {
      font-family: var(--font-display);
      font-size: 24px;
      font-weight: 700;
      color: var(--text-primary);
      margin-bottom: 8px;
    }

    .empty-sub {
      font-size: 14px;
      color: var(--text-secondary);
      margin-bottom: 24px;
    }

    .empty-divider {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 20px 0;
    }

    .empty-divider span:not(.dot-mid) {
      flex: 1;
      height: 1px;
      background: var(--border);
    }

    .dot-mid {
      color: var(--accent);
      font-size: 8px;
    }

    .empty-hint {
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.7;
    }

    /* Info card */
    .info-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .info-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px 0;
      border-bottom: 1px solid var(--border);
    }

    .info-item:last-child { border-bottom: none; padding-bottom: 0; }
    .info-item:first-child { padding-top: 0; }

    .info-label {
      font-family: var(--font-display);
      font-size: 11px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    .info-value {
      font-size: 13px;
      color: var(--text-primary);
      font-weight: 500;
    }

    .info-value.link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--accent);
      text-decoration: none;
    }

    .info-value.link:hover { text-decoration: underline; }

    @media (max-width: 768px) {
      .about-card-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class AboutComponent {}
