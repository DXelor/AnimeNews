import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, map, timeout, firstValueFrom } from 'rxjs';

export interface AnimeNews {
  id: string;
  title: string;
  url: string;
  src: string;
  date: Date;
  category: string;
  description: string;
}

const ANN_RSS = 'https://www.animenewsnetwork.com/all/rss.xml?ann-edition=w';

// Multiple CORS proxies tried in order until one succeeds
const PROXIES: Array<{
  build: (url: string) => string;
  extract: (body: any) => string;
  json: boolean;
}> = [
  {
    build: (url) => `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
    extract: (body) => body?.contents ?? '',
    json: true
  },
  {
    build: (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
    extract: (body) => (typeof body === 'string' ? body : ''),
    json: false
  },
  {
    build: (url) => `https://thingproxy.freeboard.io/fetch/${url}`,
    extract: (body) => (typeof body === 'string' ? body : ''),
    json: false
  }
];

// const 

@Injectable({ providedIn: 'root' })
export class AnimeNewsService {
  private http = inject(HttpClient);

  getNews(count = 20): Observable<AnimeNews[]> {
    return new Observable<AnimeNews[]>(observer => {
      this.tryProxies(count)
        .then(news => { observer.next(news); observer.complete(); })
        .catch(() => { observer.next(this.getMockNews(count)); observer.complete(); });
    });
  }

  private async tryProxies(count: number): Promise<AnimeNews[]> {
    for (const proxy of PROXIES) {
      try {
        const url = proxy.build(ANN_RSS);
        let body: any;

        try {
          body = await firstValueFrom(
            this.http.get(url).pipe(timeout(8000))
          );
        } catch {
          body = await firstValueFrom(
            this.http.get(url, { responseType: 'text' }).pipe(timeout(8000))
          );
        }

        const raw = proxy.extract(body) || (typeof body === 'string' ? body : '');
        if (!raw || raw.length < 100) continue;

        const news = this.parseRss(raw, count);
        if (news.length > 0) {
          console.info(`[ANN] Loaded via proxy: ${url.split('?')[0]}`);
          return news;
        }
      } catch (err) {
        console.warn(`[ANN] Proxy failed, trying next...`, err);
      }
    }
    throw new Error('All proxies failed');
  }

  private parseRss(xmlStr: string, count: number): AnimeNews[] {
    try {
      const parser = new DOMParser();
      const xml = parser.parseFromString(xmlStr, 'text/xml');

      if (xml.querySelector('parsererror')) {
        console.warn('[ANN] RSS parse error');
        return [];
      }

      const items = Array.from(xml.querySelectorAll('item')).slice(0, count);
      if (items.length === 0) return [];

      return items.map((item, i) => {
        const title = item.querySelector('title')?.textContent?.trim() || 'Untitled';

        // <link> in RSS is a text node sibling, not an attribute
        const linkEl = item.querySelector('link');
        const link =
          linkEl?.nextSibling?.textContent?.trim() ||
          linkEl?.textContent?.trim() ||
          '#';

        const pubDate = item.querySelector('pubDate')?.textContent || '';
        const description = item.querySelector('description')?.textContent || '';
        const enclosure = item.querySelector('enclosure');
        const imgMatch = description.match(/src=["']([^"']+\.(jpg|jpeg|png|webp|gif))/i);

        let category = 'News';
        const t = title.toLowerCase();
        if (t.includes('review')) category = 'Review';
        else if (t.includes('feature') || t.includes('column')) category = 'Feature';
        else if (t.includes('preview')) category = 'Preview';
        else if (t.includes('interview')) category = 'Interview';

        const cleanDesc = description
          .replace(/<[^>]*>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#039;/g, "'")
          .replace(/&[a-z]+;/gi, ' ')
          .trim()
          .slice(0, 220);

        const imgSrc =
          enclosure?.getAttribute('url') ||
          imgMatch?.[1] ||
          this.getPlaceholder(i);

        return {
          id: `ann-${i}-${Date.now()}`,
          title,
          url: link,
          src: imgSrc,
          date: pubDate ? new Date(pubDate) : new Date(Date.now() - i * 3_600_000),
          category,
          description: cleanDesc || 'Click to read the full article on Anime News Network.'
        };
      });
    } catch (e) {
      console.error('[ANN] Failed to parse RSS', e);
      return [];
    }
  }

  private getPlaceholder(i: number): string {
    const colors = ['1a1a2e', '16213e', '0f3460', '1b1b2f', '2c2c54'];
    return `https://placehold.co/600x340/${colors[i % colors.length]}/e63946?text=ANN+News`;
  }

  private getMockNews(count: number): AnimeNews[] {
    console.warn('[ANN] Using mock data — all API proxies failed');
    const mockData = [
      { title: 'My Hero Academia Season 8 Announces Final Arc Premiere Date', category: 'News', description: 'The beloved superhero anime series concludes its epic run with a final season packed with emotional battles and long-awaited resolutions.' },
      { title: 'Demon Slayer: Infinity Castle Arc Gets Theatrical Release', category: 'Feature', description: "Ufotable's highly anticipated adaptation of the Infinity Castle arc is coming as a multi-part film event, beginning this year." },
      { title: "Frieren: Beyond Journey's End Wins Anime of the Year", category: 'News', description: 'The heartfelt elf adventure takes home the top prize at the prestigious Crunchyroll Anime Awards annual ceremony.' },
      { title: 'One Piece Live Action Season 2 — Full Cast Revealed', category: 'News', description: 'Netflix announces the complete cast for the second season including characters from the beloved Alabasta Kingdom arc.' },
      { title: 'Chainsaw Man Season 2 Release Window Confirmed by MAPPA', category: 'News', description: 'The studio teases a return for Denji and the Public Safety Devil Hunters with a new trailer and key art.' },
      { title: 'Jujutsu Kaisen Manga Ends — Final Chapter Review', category: 'Review', description: "Gege Akutami's dark fantasy epic concludes after a thrilling five-year run in Weekly Shonen Jump." },
      { title: 'Attack on Titan: The Last Attack Film Breaks Box Office Records', category: 'News', description: 'The compilation film surpasses expectations worldwide, becoming the highest-grossing anime film of the quarter globally.' },
      { title: 'Blue Lock Season 2 — Episode 12 Review', category: 'Review', description: 'The ego football series delivers another stunning episode as Isagi reaches new heights of intuition on the pitch.' },
      { title: 'Sword Art Online: Alicization Gets 4K Remaster Blu-ray', category: 'News', description: 'A-1 Pictures announces a premium edition remaster of one of the franchise most beloved arcs in stunning 4K.' },
      { title: 'Spy x Family Season 3 Announced With New Key Visual', category: 'News', description: 'The Forger family returns for more hilarious covert family missions in the eagerly awaited third installment.' },
      { title: 'Vinland Saga — Best Historical Anime of the Decade?', category: 'Feature', description: "A deep dive into how Makoto Yukimura's epic redefined what historical manga adaptations can achieve." },
      { title: 'Dan Da Dan — Horror Comedy Perfection This Season', category: 'Review', description: "Science SARU's supernatural romcom continues to impress with its unhinged visual energy and genuine emotional heart." },
      { title: 'Hunter x Hunter Manga Resumes After Long Hiatus', category: 'News', description: 'Yoshihiro Togashi confirms new chapters are in production as the Dark Continent arc finally inches forward.' },
      { title: 'Mushoku Tensei Season 3 — First Trailer Breakdown', category: 'Feature', description: "We analyze every frame of the new trailer for the isekai series' highly anticipated third season." },
      { title: 'Anime Industry Report: Record Global Revenue in 2024', category: 'News', description: 'The Japan Animation Association releases its annual report showing unprecedented global growth and streaming adoption.' }
    ];

    return Array.from({ length: Math.min(count, mockData.length) }, (_, i) => ({
      id: `mock-${i}`,
      title: mockData[i].title,
      url: 'https://www.animenewsnetwork.com',
      src: `https://placehold.co/600x340/1c1c2e/e63946?text=${encodeURIComponent(mockData[i].category)}`,
      date: new Date(Date.now() - i * 6 * 60 * 60 * 1000),
      category: mockData[i].category,
      description: mockData[i].description
    }));
  }
}
