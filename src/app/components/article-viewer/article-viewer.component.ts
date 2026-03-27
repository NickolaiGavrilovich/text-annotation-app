import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Annotation } from '../../models/annotation.model';
import { Article } from '../../models/article.model';
import { ArticleService } from '../../services/article.service';
import { AnnotationService } from '../../services/annotation.service';
import { SelectionService, SelectionResult } from '../../services/selection.service';
import { AnnotationLayerComponent } from '../annotation-layer/annotation-layer.component';
import { TooltipComponent } from '../tooltip/tooltip.component';

@Component({
  selector: 'app-article-viewer',
  standalone: true,
  imports: [CommonModule, FormsModule, AnnotationLayerComponent, TooltipComponent],
  templateUrl: './article-viewer.component.html',
  styleUrl: './article-viewer.component.scss',
})
export class ArticleViewerComponent implements OnInit, OnDestroy {
  @ViewChild('viewerRoot') viewerRootRef?: ElementRef<HTMLElement>;
  @ViewChild(AnnotationLayerComponent) annotationLayerRef?: AnnotationLayerComponent;

  article: Article | null = null;
  editingAnnotationId: string | null = null;
  selectedAnnotationId: string | null = null;

  tooltip = {
    visible: false,
    text: '',
    x: 0,
    y: 0,
  };

  toolbar = {
    visible: false,
    mode: 'create' as 'create' | 'edit',
    editingAnnotationId: null as string | null,
    x: 0,
    y: 0,
    startOffset: 0,
    endOffset: 0,
    selectedText: '',
    color: '#facc15',
    comment: '',
  };

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly articleService: ArticleService,
    private readonly annotationService: AnnotationService,
    private readonly selectionService: SelectionService,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const articleId = params.get('id');
      if (!articleId) {
        this.article = null;
        return;
      }

      this.articleService.setSelectedArticle(articleId);
      this.articleService
        .getById(articleId)
        .pipe(takeUntil(this.destroy$))
        .subscribe((article) => {
          this.article = article;
        });
    });
  }

  onSelection(selection: SelectionResult): void {
    if (!this.article) {
      return;
    }

    const position = this.getToolbarPosition(selection.rect);
    this.toolbar = {
      visible: true,
      mode: 'create',
      editingAnnotationId: null,
      x: position.x,
      y: position.y,
      startOffset: selection.startOffset,
      endOffset: selection.endOffset,
      selectedText: selection.selectedText,
      color: '#facc15',
      comment: '',
    };
  }

  private getToolbarPosition(selectionRect: DOMRect): { x: number; y: number } {
    const rootRect = this.viewerRootRef?.nativeElement.getBoundingClientRect();
    if (!rootRect) {
      return { x: 0, y: 0 };
    }

    const toolbarWidth = 360;
    const toolbarHeight = 52;
    const spacing = 8;

    let x = selectionRect.left - rootRect.left;
    let y = selectionRect.bottom - rootRect.top + spacing;

    const maxX = Math.max(0, rootRect.width - toolbarWidth - spacing);
    x = Math.min(Math.max(spacing, x), maxX);

    const overflowsBottom = y + toolbarHeight > rootRect.height;
    if (overflowsBottom) {
      y = selectionRect.top - rootRect.top - toolbarHeight - spacing;
    }
    y = Math.max(spacing, y);

    return { x: Math.round(x), y: Math.round(y) };
  }

  saveAnnotation(): void {
    if (!this.article) {
      return;
    }

    if (this.toolbar.mode === 'edit' && this.toolbar.editingAnnotationId) {
      this.saveEditedAnnotation(this.toolbar.editingAnnotationId);
      return;
    }

    const newAnnotation = this.annotationService.createAnnotation({
      articleId: this.article.id,
      startOffset: this.toolbar.startOffset,
      endOffset: this.toolbar.endOffset,
      selectedText: this.toolbar.selectedText,
      color: this.toolbar.color,
      comment: this.toolbar.comment,
    });

    if (
      this.annotationService.hasOverlap(newAnnotation, this.article.annotations)
    ) {
      this.closeToolbar();
      this.selectionService.clearSelection();
      return;
    }

    this.articleService.updateAnnotations(this.article.id, [
      ...this.article.annotations,
      newAnnotation,
    ]);
    this.selectedAnnotationId = newAnnotation.id;
    this.closeToolbar();
    this.selectionService.clearSelection();
  }

  startEditAnnotation(annotation: Annotation): void {
    this.selectedAnnotationId = annotation.id;
    this.editingAnnotationId = annotation.id;

    const rect = this.annotationLayerRef?.getAnnotationRect(annotation.id);
    const position = rect ? this.getToolbarPosition(rect) : { x: 12, y: 12 };

    this.toolbar = {
      visible: true,
      mode: 'edit',
      editingAnnotationId: annotation.id,
      x: position.x,
      y: position.y,
      startOffset: annotation.startOffset,
      endOffset: annotation.endOffset,
      selectedText: annotation.selectedText,
      color: annotation.color,
      comment: annotation.comment,
    };
  }

  cancelEditAnnotation(): void {
    this.editingAnnotationId = null;
    this.closeToolbar();
  }

  saveEditedAnnotation(annotationId: string): void {
    if (!this.article) {
      return;
    }

    const updatedAnnotations = this.article.annotations.map((annotation) =>
      annotation.id === annotationId
        ? {
            ...annotation,
            color: this.toolbar.color,
            comment: this.toolbar.comment.trim(),
          }
        : annotation,
    );

    this.articleService.updateAnnotations(this.article.id, updatedAnnotations);
    this.cancelEditAnnotation();
  }

  deleteAnnotation(annotationId: string): void {
    if (!this.article) {
      return;
    }

    const updatedAnnotations = this.article.annotations.filter(
      (annotation) => annotation.id !== annotationId,
    );

    this.articleService.updateAnnotations(this.article.id, updatedAnnotations);
    if (this.editingAnnotationId === annotationId) {
      this.cancelEditAnnotation();
    }
    if (this.selectedAnnotationId === annotationId) {
      this.selectedAnnotationId = null;
    }
  }

  trackByAnnotationId(_: number, annotation: Annotation): string {
    return annotation.id;
  }

  selectAnnotation(annotation: Annotation): void {
    this.selectedAnnotationId = annotation.id;
  }

  getSortedAnnotations(): Annotation[] {
    if (!this.article) {
      return [];
    }

    return [...this.article.annotations].sort(
      (a, b) => a.startOffset - b.startOffset,
    );
  }

  closeToolbar(): void {
    this.toolbar.visible = false;
    this.toolbar.mode = 'create';
    this.toolbar.editingAnnotationId = null;
    this.toolbar.color = '#facc15';
    this.toolbar.comment = '';
  }

  editArticle(): void {
    if (!this.article) {
      return;
    }

    this.router.navigate(['/articles', this.article.id, 'edit']);
  }

  deleteArticle(): void {
    if (!this.article) {
      return;
    }

    this.articleService.deleteArticle(this.article.id);
    this.router.navigate(['/articles']);
  }

  onAnnotationHover(event: { annotation: Annotation; x: number; y: number }): void {
    this.selectedAnnotationId = event.annotation.id;
    this.tooltip = {
      visible: true,
      text: event.annotation.comment || event.annotation.selectedText,
      x: event.x,
      y: event.y,
    };
  }

  onAnnotationMove(position: { x: number; y: number }): void {
    this.tooltip.x = position.x;
    this.tooltip.y = position.y;
  }

  onAnnotationLeave(): void {
    this.tooltip.visible = false;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
