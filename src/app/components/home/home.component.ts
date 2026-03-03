import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnimeNewsService, AnimeNews } from '../../services/anime-news.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  private newsService = inject(AnimeNewsService);

  slides: AnimeNews[] = [];
  loading = true;
  current = 0;
  prev = -1;

  private interval?: ReturnType<typeof setInterval>;
  private touchStartX = 0;

  ngOnInit() {
    this.newsService.getNews(5).subscribe(news => {
      this.slides = news;
      this.loading = false;
      this.startAutoplay();
    });
  }

  ngOnDestroy() {
    this.stopAutoplay();
  }

  goTo(index: number) {
    this.prev = this.current;
    this.current = index;
    this.resetAutoplay();
  }

  next_() {
    this.goTo((this.current + 1) % this.slides.length);
  }

  prev_() {
    this.goTo((this.current - 1 + this.slides.length) % this.slides.length);
  }

  onTouchStart(e: TouchEvent) {
    this.touchStartX = e.changedTouches[0].clientX;
  }

  onTouchEnd(e: TouchEvent) {
    const dx = e.changedTouches[0].clientX - this.touchStartX;
    if (Math.abs(dx) > 50) dx < 0 ? this.next_() : this.prev_();
  }

  onImgError(e: Event, i: number) {
    (e.target as HTMLImageElement).src =
      `https://placehold.co/600x340/1c1c2e/e63946?text=Anime+News`;
  }

  private startAutoplay() {
    this.interval = setInterval(() => this.next_(), 5000);
  }

  private stopAutoplay() {
    if (this.interval) clearInterval(this.interval);
  }

  private resetAutoplay() {
    this.stopAutoplay();
    this.startAutoplay();
  }
}
