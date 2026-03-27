import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ArticleService } from '../../services/article.service';
import { Article } from '../../models/article.model';
import { Subject, takeUntil } from 'rxjs';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-article-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './article-list.component.html',
  styleUrl: './article-list.component.scss',
})
export class ArticleListComponent implements OnInit, OnDestroy {
  articles: Article[] = [];
  private readonly destroy$ = new Subject<void>();

  constructor(private readonly articleService: ArticleService) {}

  ngOnInit(): void {
    this.articleService
      .getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe((articles) => {
        this.articles = articles;
      });
  }

  trackById(_: number, article: Article): string {
    return article.id;
  }

  deleteArticle(id: string, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.articleService.deleteArticle(id);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
