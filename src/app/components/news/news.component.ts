import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnimeNewsService, AnimeNews } from '../../services/anime-news.service';

@Component({
  selector: 'app-news',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="news-page page-enter">
      <div class="container">
        <!-- Header -->
        <div class="page-header">
          <div>
            <h1 class="page-title">Latest News</h1>
          </div>
          <div class="news-stats" *ngIf="!loading">
            <span class="stat">{{ totalNews }} articles</span>
            <span class="stat-sep">·</span>
            <span class="stat">Page {{ currentPage }} of {{ totalPages }}</span>
          </div>
        </div>

        <!-- Filter tabs -->
        <div class="filter-tabs">
          <button class="tab" [class.active]="activeFilter === 'all'" (click)="setFilter('all')">All</button>
          <button class="tab" [class.active]="activeFilter === 'News'" (click)="setFilter('News')">News</button>
          <button class="tab" [class.active]="activeFilter === 'Review'" (click)="setFilter('Review')">Reviews</button>
          <button class="tab" [class.active]="activeFilter === 'Feature'" (click)="setFilter('Feature')">Features</button>
        </div>

        <!-- News grid -->
        @if (loading) {
          <div class="news-grid">
            @for (i of [1,2,3,4,5,6,7,8,9,10]; track i) {
              <div class="news-card skeleton-card">
                <div class="skeleton" style="height:180px;margin-bottom:16px;border-radius:8px"></div>
                <div class="skeleton" style="height:14px;width:60px;margin-bottom:12px;border-radius:4px"></div>
                <div class="skeleton" style="height:20px;margin-bottom:8px;border-radius:4px"></div>
                <div class="skeleton" style="height:20px;width:80%;margin-bottom:16px;border-radius:4px"></div>
                <div class="skeleton" style="height:14px;margin-bottom:6px;border-radius:4px"></div>
                <div class="skeleton" style="height:14px;width:70%;border-radius:4px"></div>
              </div>
            }
          </div>
        } @else if (pageNews.length > 0) {
          <div class="news-grid">
            @for (article of pageNews; track article.id) {
              <article class="news-card" (click)="openArticle(article.url)">
                <div class="card-img-wrap">
                  <img [src]="article.src" [alt]="article.title" loading="lazy" (error)="onImgError($event)">
                  <span class="card-badge badge" [ngClass]="'badge-' + article.category.toLowerCase()">{{ article.category }}</span>
                </div>
                <div class="card-body">
                  <h3 class="card-title">{{ article.title }}</h3>
                  <p class="card-desc">{{ article.description }}</p>
                  <div class="card-footer">
                    <time class="card-date" [dateTime]="article.date.toISOString()">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      {{ article.date | date:'MMM d, y' }}
                    </time>
                    <span class="card-read">
                      Read
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                    </span>
                  </div>
                </div>
              </article>
            }
          </div>
        } @else {
          <div class="error-msg">
            <div class="icon">🔍</div>
            <p>No articles found for this filter.</p>
          </div>
        }

        <!-- Pagination -->
        @if (!loading && totalPages > 1) {
          <nav class="pagination" aria-label="Pagination">
            <button class="page-btn" [disabled]="currentPage === 1" (click)="goToPage(1)" aria-label="First page">
              «
            </button>
            <button class="page-btn" [disabled]="currentPage === 1" (click)="goToPage(currentPage - 1)" aria-label="Previous page">
              ‹
            </button>

            @for (page of visiblePages; track page) {
              @if (page === -1) {
                <span class="page-ellipsis">…</span>
              } @else {
                <button class="page-btn" [class.active]="page === currentPage" (click)="goToPage(page)">
                  {{ page }}
                </button>
              }
            }

            <button class="page-btn" [disabled]="currentPage === totalPages" (click)="goToPage(currentPage + 1)" aria-label="Next page">
              ›
            </button>
            <button class="page-btn" [disabled]="currentPage === totalPages" (click)="goToPage(totalPages)" aria-label="Last page">
              »
            </button>
          </nav>
        }

        <!-- Load more older news note -->
        @if (!loading && currentPage === totalPages) {
          <p class="older-note">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            You've reached the oldest articles in this batch.
            <a href="https://www.animenewsnetwork.com/news" target="_blank" rel="noopener">Browse full archive on ANN ↗</a>
          </p>
        }
      </div>
    </section>
  `,
  styles: [`
    .news-page { padding: 40px 0 80px; }

    /* Header */
    .page-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 28px;
    }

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

    .news-stats {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-display);
      font-size: 13px;
      color: var(--text-muted);
    }

    .stat-sep { color: var(--border); }

    /* Filters */
    .filter-tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 28px;
      flex-wrap: wrap;
    }

    .tab {
      padding: 7px 18px;
      border-radius: 100px;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font-display);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.04em;
      cursor: pointer;
      transition: all 0.2s;
    }

    .tab:hover { border-color: var(--accent); color: var(--accent); }
    .tab.active { background: var(--accent); border-color: var(--accent); color: white; }

    /* Grid */
    .news-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
    }

    /* Card */
    .news-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      cursor: pointer;
      transition: all 0.25s ease;
      display: flex;
      flex-direction: column;
    }

    .news-card:hover {
      border-color: var(--border-accent);
      transform: translateY(-4px);
      box-shadow: var(--shadow), var(--shadow-accent);
    }

    .card-img-wrap {
      position: relative;
      overflow: hidden;
      height: 180px;
    }

    .card-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }

    .news-card:hover .card-img-wrap img {
      transform: scale(1.05);
    }

    .card-badge {
      position: absolute;
      top: 12px;
      left: 12px;
    }

    .card-body {
      padding: 16px 18px 14px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .card-title {
      font-family: var(--font-display);
      font-size: 16px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--text-primary);
      margin-bottom: 8px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-desc {
      font-size: 13px;
      color: var(--text-secondary);
      line-height: 1.6;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      flex: 1;
    }

    .card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
    }

    .card-date {
      display: flex;
      align-items: center;
      gap: 5px;
      font-family: var(--font-display);
      font-size: 12px;
      color: var(--text-muted);
    }

    .card-read {
      display: flex;
      align-items: center;
      gap: 4px;
      font-family: var(--font-display);
      font-size: 12px;
      font-weight: 700;
      color: var(--accent);
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    /* Badge */
    .badge-news { background: var(--accent); color: white; }
    .badge-review { background: var(--gold); color: #1a1a00; }
    .badge-feature { background: #7b4cff; color: white; }
    .badge-preview { background: #00b4d8; color: #001f2a; }
    .badge-interview { background: #06d6a0; color: #003a2a; }

    /* Skeleton card */
    .skeleton-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 0;
      overflow: hidden;
      cursor: default;
    }

    .skeleton-card > div:first-child {
      border-radius: 0;
      margin-bottom: 0;
    }

    .skeleton-card > div:not(:first-child) {
      margin-left: 18px;
      margin-right: 18px;
    }

    .skeleton-card > div:last-child { margin-bottom: 18px; }

    /* Pagination */
    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-top: 48px;
      flex-wrap: wrap;
    }

    .page-btn {
      min-width: 40px;
      height: 40px;
      padding: 0 10px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--bg-card);
      color: var(--text-secondary);
      font-family: var(--font-display);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .page-btn:hover:not(:disabled) {
      border-color: var(--accent);
      color: var(--accent);
    }

    .page-btn.active {
      background: var(--accent);
      border-color: var(--accent);
      color: white;
    }

    .page-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .page-ellipsis {
      color: var(--text-muted);
      padding: 0 4px;
      font-size: 18px;
    }

    /* Older note */
    .older-note {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 24px;
      font-size: 13px;
      color: var(--text-muted);
    }

    .older-note a {
      color: var(--accent);
      text-decoration: none;
      font-weight: 600;
    }

    .older-note a:hover { text-decoration: underline; }

    @media (max-width: 500px) {
      .news-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class NewsComponent implements OnInit {
  private newsService = inject(AnimeNewsService);

  allNews: AnimeNews[] = [];
  filteredNews: AnimeNews[] = [];
  pageNews: AnimeNews[] = [];
  loading = true;

  currentPage = 1;
  itemsPerPage = 10;
  activeFilter = 'all';

  get totalNews() { return this.filteredNews.length; }
  get totalPages() { return Math.ceil(this.totalNews / this.itemsPerPage); }

  get visiblePages(): number[] {
    const pages: number[] = [];
    const total = this.totalPages;
    const cur = this.currentPage;

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (cur > 3) pages.push(-1);
      for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i);
      if (cur < total - 2) pages.push(-1);
      pages.push(total);
    }
    return pages;
  }

  ngOnInit() {
    this.newsService.getNews(50).subscribe(news => {
      // Sort newest first
      this.allNews = news.sort((a, b) => b.date.getTime() - a.date.getTime());
      this.applyFilter();
      this.loading = false;
    });
  }

  setFilter(filter: string) {
    this.activeFilter = filter;
    this.currentPage = 1;
    this.applyFilter();
  }

  applyFilter() {
    this.filteredNews = this.activeFilter === 'all'
      ? this.allNews
      : this.allNews.filter(n => n.category === this.activeFilter);
    this.updatePage();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.updatePage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  updatePage() {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    this.pageNews = this.filteredNews.slice(start, start + this.itemsPerPage);
  }

  openArticle(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  onImgError(e: Event) {
    (e.target as HTMLImageElement).src =
      'https://placehold.co/600x340/1c1c2e/e63946?text=Anime+News';
  }
}
