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

const ANN_RSS    = 'https://www.animenewsnetwork.com/all/rss.xml?ann-edition=w';
const JIKAN_BASE = 'https://api.jikan.moe/v4';
const ANN_IMG_BASE = 'https://www.animenewsnetwork.com';

const PROXIES: Array<{ build(u: string): string; extract(b: any): string; json: boolean }> = [
  {
    build:   (u) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`,
    extract: (b) => b?.contents ?? '',
    json: true
  },
  {
    build:   (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`,
    extract: (b) => (typeof b === 'string' ? b : ''),
    json: false
  },
  {
    build:   (u) => `https://thingproxy.freeboard.io/fetch/${u}`,
    extract: (b) => (typeof b === 'string' ? b : ''),
    json: false
  }
];

// Words to strip when building the Jikan search query from a news title
const NOISE_WORDS = [
  'anime','manga','season','episode','arc','film','movie','series','ova','ona',
  'announces','announced','gets','reveals','confirmed','release','date','review',
  'preview','trailer','teaser','key','visual','cast','staff','new','latest',
  'official','streaming','simulcast','special','event','volume','chapter',
  'feature','interview','report','breakdown','watch','first','second','final',
  'win','wins','breaks','record','records','global','worldwide','theatrical',
  '—','-','&',':'
];

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class AnimeNewsService {
  private http = inject(HttpClient);

  /** In-memory cache: anime name → image URL */
  private imgCache = new Map<string, string>();

  // ── Public API ──────────────────────────────────────────────────────────────

  getNews(count = 20): Observable<AnimeNews[]> {
    return new Observable<AnimeNews[]>(observer => {
      this.tryProxies(count)
        .then(news => { observer.next(news); observer.complete(); })
        .catch(() => { observer.next(this.getMockNews(count)); observer.complete(); });
    });
  }

  // ── RSS fetching ────────────────────────────────────────────────────────────

  private async tryProxies(count: number): Promise<AnimeNews[]> {
    for (const proxy of PROXIES) {
      try {
        const url = proxy.build(ANN_RSS);
        let raw = '';

        if (proxy.json) {
          const body = await firstValueFrom(
            this.http.get<any>(url).pipe(timeout(10000))
          );
          raw = proxy.extract(body);
        } else {
          const body = await firstValueFrom(
            this.http.get(url, { responseType: 'text' }).pipe(timeout(10000))
          );
          raw = proxy.extract(body) || body;
        }

        if (!raw || raw.length < 200) continue;

        const news = this.parseRss(raw, count);
        if (news.length === 0) continue;

        console.info(`[ANN] ✓ ${news.length} articles fetched`);

        // Enrich with Jikan images (non-blocking — fills in as they arrive)
        this.enrichWithJikanImages(news);

        return news;
      } catch {
        console.warn('[ANN] Proxy failed, trying next...');
      }
    }
    throw new Error('All proxies failed');
  }

  // ── RSS parsing ─────────────────────────────────────────────────────────────

  private parseRss(xmlStr: string, count: number): AnimeNews[] {
    try {
      const parser = new DOMParser();
      const xml = parser.parseFromString(xmlStr, 'text/xml');
      if (xml.querySelector('parsererror')) return [];

      const items = Array.from(xml.querySelectorAll('item')).slice(0, count);
      if (!items.length) return [];

      return items.map((item, i) => {
        const title = item.querySelector('title')?.textContent?.trim() || 'Untitled';

        const linkEl = item.querySelector('link');
        const link   = linkEl?.nextSibling?.textContent?.trim()
                    || linkEl?.textContent?.trim()
                    || '#';

        const pubDate = item.querySelector('pubDate')?.textContent || '';
        const rawDesc  = item.querySelector('description')?.textContent || '';

        // ── Image: try RSS fields first ──────────────────────────────────
        const enclosure = item.querySelector('enclosure');
        const encImg = enclosure?.getAttribute('type')?.startsWith('image')
          ? (enclosure.getAttribute('url') ?? '') : '';

        let descImg = '';
        if (rawDesc) {
          const tmp = document.createElement('div');
          tmp.innerHTML = rawDesc;
          const firstImg = tmp.querySelector('img');
          if (firstImg) {
            let src = firstImg.getAttribute('src') || '';
            if (src.startsWith('//')) src = 'https:' + src;
            else if (src.startsWith('/')) src = ANN_IMG_BASE + src;
            descImg = src;
          }
        }

        const regexImg = (() => {
          const m = rawDesc.match(/(?:src|data-src)=["']([^"']*(?:jpg|jpeg|png|webp|gif)[^"']*)/i);
          if (!m) return '';
          let s = m[1];
          if (s.startsWith('//')) s = 'https:' + s;
          else if (s.startsWith('/')) s = ANN_IMG_BASE + s;
          return s;
        })();

        // Use RSS image for now; Jikan will upgrade it asynchronously
        const imgSrc = encImg || descImg || regexImg || this.getPlaceholder(i);

        // ── Plain description ────────────────────────────────────────────
        const tmp2 = document.createElement('div');
        tmp2.innerHTML = rawDesc;
        const plainDesc = (tmp2.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 240);

        // ── Category ─────────────────────────────────────────────────────
        let category = 'News';
        const t = title.toLowerCase();
        if      (t.includes('review'))                        category = 'Review';
        else if (t.includes('feature') || t.includes('column')) category = 'Feature';
        else if (t.includes('preview'))                       category = 'Preview';
        else if (t.includes('interview'))                     category = 'Interview';

        return {
          id:          `ann-${i}-${Date.now()}`,
          title,
          url:         link,
          src:         imgSrc,
          date:        pubDate ? new Date(pubDate) : new Date(Date.now() - i * 3_600_000),
          category,
          description: plainDesc || 'Click to read the full article on Anime News Network.'
        };
      });
    } catch (e) {
      console.error('[ANN] RSS parse failed', e);
      return [];
    }
  }

  // ── Jikan image enrichment ──────────────────────────────────────────────────

  /**
   * For each news article, extract the anime name from the title,
   * query Jikan, and replace the image URL with the MAL cover art.
   * Results are cached to avoid duplicate requests.
   * Jikan allows ~3 req/s, so we stagger with a small delay.
   */
  private enrichWithJikanImages(articles: AnimeNews[]): void {
    articles.forEach((article, idx) => {
      const query = this.extractAnimeQuery(article.title);
      if (!query) return;

      // Stagger requests: 400ms apart to respect Jikan rate limit
      setTimeout(() => {
        this.fetchJikanImage(query).then(imgUrl => {
          if (imgUrl) {
            article.src = imgUrl;
            console.info(`[Jikan] ✓ Image for "${query}": ${imgUrl.slice(0, 60)}...`);
          }
        });
      }, idx * 400);
    });
  }

  private async fetchJikanImage(query: string): Promise<string> {
    // Return cached result immediately
    if (this.imgCache.has(query)) {
      return this.imgCache.get(query)!;
    }

    try {
      const url  = `${JIKAN_BASE}/anime?q=${encodeURIComponent(query)}&limit=1&sfw=true`;
      const resp = await firstValueFrom(
        this.http.get<any>(url).pipe(
          timeout(8000),
          catchError(() => of(null))
        )
      );

      const entry = resp?.data?.[0];
      if (!entry) return '';

      // Prefer large, then regular, then small
      const img =
        entry.images?.jpg?.large_image_url ||
        entry.images?.jpg?.image_url       ||
        entry.images?.webp?.large_image_url ||
        '';

      this.imgCache.set(query, img);
      return img;
    } catch {
      return '';
    }
  }

  /**
   * Extract the most likely anime/manga title from an ANN news headline.
   * Strategy: remove common noise words, keep the longest remaining phrase.
   */
  private extractAnimeQuery(title: string): string {
    // Many ANN titles have the format:  "Anime Name Gets Season 2"
    // or "Demon Slayer: Infinity Castle Arc Confirmed"
    // We try to grab the part before action words

    // 1. Split on common separating patterns
    const actionParts = title.split(/\s+(?:gets|get|announces|confirmed|reveals|wins|breaks|set|slated|to)\s+/i);
    let candidate = actionParts[0]?.trim() || title;

    // 2. Remove trailing punctuation and noise
    candidate = candidate.replace(/[—:\-]+\s*$/, '').trim();

    // 3. Strip noise words from the candidate
    const words = candidate.split(/\s+/).filter(w => {
      const lower = w.toLowerCase().replace(/[^a-z]/g, '');
      return lower.length > 1 && !NOISE_WORDS.includes(lower);
    });

    // Need at least 1 meaningful word
    if (!words.length) return '';

    // 4. Take up to first 4 words (enough for a title, avoids over-specifying)
    return words.slice(0, 4).join(' ');
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  private getPlaceholder(i: number): string {
    const colors = ['1a1a2e', '16213e', '0f3460', '1b1b2f', '2c2c54'];
    return `https://placehold.co/600x340/${colors[i % colors.length]}/e63946?text=ANN+News`;
  }

  private getMockNews(count: number): AnimeNews[] {
    console.warn('[ANN] Using mock data — all proxies failed');
    const items = [
      { title: 'My Hero Academia Season 8 Announces Final Arc Premiere Date',     category: 'News',    q: 'My Hero Academia' },
      { title: 'Demon Slayer: Infinity Castle Arc Gets Theatrical Release',        category: 'Feature', q: 'Demon Slayer' },
      { title: "Frieren: Beyond Journey's End Wins Anime of the Year",            category: 'News',    q: 'Frieren' },
      { title: 'One Piece Live Action Season 2 — Full Cast Revealed',             category: 'News',    q: 'One Piece' },
      { title: 'Chainsaw Man Season 2 Release Window Confirmed by MAPPA',         category: 'News',    q: 'Chainsaw Man' },
      { title: 'Jujutsu Kaisen Manga Ends — Final Chapter Review',                category: 'Review',  q: 'Jujutsu Kaisen' },
      { title: 'Attack on Titan: The Last Attack Film Breaks Box Office Records', category: 'News',    q: 'Attack on Titan' },
      { title: 'Blue Lock Season 2 — Episode 12 Review',                          category: 'Review',  q: 'Blue Lock' },
      { title: 'Sword Art Online: Alicization Gets 4K Remaster Blu-ray',          category: 'News',    q: 'Sword Art Online' },
      { title: 'Spy x Family Season 3 Announced With New Key Visual',             category: 'News',    q: 'Spy x Family' },
      { title: 'Vinland Saga — Best Historical Anime of the Decade?',             category: 'Feature', q: 'Vinland Saga' },
      { title: 'Dan Da Dan — Horror Comedy Perfection This Season',               category: 'Review',  q: 'Dan Da Dan' },
      { title: 'Hunter x Hunter Manga Resumes After Long Hiatus',                 category: 'News',    q: 'Hunter x Hunter' },
      { title: 'Mushoku Tensei Season 3 — First Trailer Breakdown',              category: 'Feature', q: 'Mushoku Tensei' },
      { title: 'Anime Industry Report: Record Global Revenue in 2024',            category: 'News',    q: '' },
    ];

    const news: AnimeNews[] = Array.from({ length: Math.min(count, items.length) }, (_, i) => ({
      id:          `mock-${i}`,
      title:       items[i].title,
      url:         'https://www.animenewsnetwork.com',
      src:         this.getPlaceholder(i),
      date:        new Date(Date.now() - i * 6 * 60 * 60 * 1000),
      category:    items[i].category,
      description: 'Click to read the full article on Anime News Network.'
    }));

    // Also enrich mock data with Jikan images
    this.enrichWithJikanImages(news);
    return news;
  }
}
