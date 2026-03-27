import { Component, OnDestroy, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ArticleService } from '../../services/article.service';
import { AnnotationService } from '../../services/annotation.service';
import { Article } from '../../models/article.model';

@Component({
  selector: 'app-article-editor',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './article-editor.component.html',
  styleUrl: './article-editor.component.scss',
})
export class ArticleEditorComponent implements OnInit, OnDestroy {
  readonly form = new FormGroup({
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    content: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  article: Article | null = null;
  isEditMode = false;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly articleService: ArticleService,
    private readonly annotationService: AnnotationService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const articleId = params.get('id');

      if (!articleId) {
        this.isEditMode = false;
        this.article = null;
        this.form.reset({ title: '', content: '' });
        return;
      }

      const article = this.articleService.getByIdSnapshot(articleId);
      if (!article) {
        this.router.navigate(['/articles']);
        return;
      }

      this.isEditMode = true;
      this.article = article;
      this.form.setValue({
        title: article.title,
        content: article.content,
      });
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const title = this.form.controls.title.value.trim();
    const content = this.form.controls.content.value;

    if (this.isEditMode && this.article) {
      const nextAnnotations = this.annotationService.remapForContentChange(
        this.article.content,
        content,
        this.article.annotations,
      );

      const updated: Article = {
        ...this.article,
        title,
        content,
        annotations: nextAnnotations,
      };

      this.articleService.updateArticle(updated);
      this.router.navigate(['/articles', updated.id, 'view']);
      return;
    }

    const created = this.articleService.createArticle({ title, content });
    this.router.navigate(['/articles', created.id, 'view']);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
