import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnimeNewsService, AnimeNews } from '../../services/anime-news.service';

@Component({
  selector: 'app-news',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './news.html',
  styleUrls: ['./news.css']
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
