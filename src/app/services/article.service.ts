import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { StorageService } from './storage.service';
import { Article } from '../models/article.model';
import { Annotation } from '../models/annotation.model';

@Injectable({ providedIn: 'root' })
export class ArticleService {
  private readonly storageKey = 'articles';
  private readonly articlesSubject = new BehaviorSubject<Article[]>([]);
  private readonly selectedArticleIdSubject = new BehaviorSubject<string | null>(
    null,
  );

  readonly articles$ = this.articlesSubject.asObservable();
  readonly selectedArticleId$ = this.selectedArticleIdSubject.asObservable();
  readonly selectedArticle$ = this.selectedArticleId$.pipe(
    map((id) => this.articlesSubject.value.find((article) => article.id === id) ?? null),
  );

  constructor(private storage: StorageService) {
    const saved = this.storage.getItem<Article[]>(this.storageKey, []);
    this.articlesSubject.next(saved);
  }

  getAll(): Observable<Article[]> {
    return this.articles$;
  }

  getById(id: string): Observable<Article | null> {
    return this.articles$.pipe(
      map((items) => items.find((item) => item.id === id) ?? null),
    );
  }

  getByIdSnapshot(id: string): Article | null {
    return this.articlesSubject.value.find((item) => item.id === id) ?? null;
  }

  createArticle(input: Pick<Article, 'title' | 'content'>): Article {
    const article: Article = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      content: input.content,
      annotations: [],
    };

    this.persist([...this.articlesSubject.value, article]);
    return article;
  }

  updateArticle(article: Article): void {
    const next = this.articlesSubject.value.map((item) =>
      item.id === article.id ? article : item,
    );
    this.persist(next);
  }

  updateAnnotations(articleId: string, annotations: Annotation[]): void {
    const article = this.getByIdSnapshot(articleId);
    if (!article) {
      return;
    }

    this.updateArticle({
      ...article,
      annotations,
    });
  }

  deleteArticle(id: string): void {
    const next = this.articlesSubject.value.filter((item) => item.id !== id);
    this.persist(next);

    if (this.selectedArticleIdSubject.value === id) {
      this.selectedArticleIdSubject.next(null);
    }
  }

  setSelectedArticle(id: string | null): void {
    this.selectedArticleIdSubject.next(id);
  }

  private persist(articles: Article[]): void {
    this.articlesSubject.next(articles);
    this.storage.setItem(this.storageKey, articles);
  }
}
