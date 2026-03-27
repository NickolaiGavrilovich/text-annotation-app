import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { Annotation } from '../../models/annotation.model';
import { SelectionService, SelectionResult } from '../../services/selection.service';

export interface AnnotationHoverEvent {
  annotation: Annotation;
  x: number;
  y: number;
}

@Component({
  selector: 'app-annotation-layer',
  standalone: true,
  templateUrl: './annotation-layer.component.html',
  styleUrl: './annotation-layer.component.scss',
})
export class AnnotationLayerComponent implements AfterViewInit, OnChanges {
  @Input({ required: true }) text = '';
  @Input({ required: true }) annotations: Annotation[] = [];
  @Input() activeAnnotationId: string | null = null;

  @Output() selectionCreated = new EventEmitter<SelectionResult>();
  @Output() annotationHover = new EventEmitter<AnnotationHoverEvent>();
  @Output() annotationLeave = new EventEmitter<void>();
  @Output() annotationMove = new EventEmitter<{ x: number; y: number }>();
  @Output() annotationClick = new EventEmitter<Annotation>();

  @ViewChild('host', { static: true }) hostRef!: ElementRef<HTMLDivElement>;

  constructor(private readonly selectionService: SelectionService) {}

  ngAfterViewInit(): void {
    this.render();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['text'] ||
      changes['annotations'] ||
      changes['activeAnnotationId']
    ) {
      this.render();
    }
  }

  getAnnotationRect(annotationId: string): DOMRect | null {
    const container = this.hostRef?.nativeElement;
    if (!container) {
      return null;
    }

    const nodes = container.querySelectorAll<HTMLElement>(
      `[data-annotation-id="${annotationId}"]`,
    );

    if (nodes.length === 0) {
      return null;
    }

    const firstRect = nodes[0].getBoundingClientRect();
    let left = firstRect.left;
    let top = firstRect.top;
    let right = firstRect.right;
    let bottom = firstRect.bottom;

    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      left = Math.min(left, rect.left);
      top = Math.min(top, rect.top);
      right = Math.max(right, rect.right);
      bottom = Math.max(bottom, rect.bottom);
    });

    return new DOMRect(left, top, right - left, bottom - top);
  }

  onMouseUp(): void {
    const container = this.hostRef.nativeElement;
    const selection = this.selectionService.getSelectionFromContainer(
      container,
      this.text,
    );

    if (selection) {
      this.selectionCreated.emit(selection);
    }
  }

  private render(): void {
    if (!this.hostRef) {
      return;
    }

    const container = this.hostRef.nativeElement;
    container.textContent = '';

    if (!this.text) {
      return;
    }

    const points = new Set<number>([0, this.text.length]);
    for (const annotation of this.annotations) {
      points.add(Math.max(0, Math.min(annotation.startOffset, this.text.length)));
      points.add(Math.max(0, Math.min(annotation.endOffset, this.text.length)));
    }

    const boundaries = [...points].sort((a, b) => a - b);

    for (let index = 0; index < boundaries.length - 1; index += 1) {
      const start = boundaries[index];
      const end = boundaries[index + 1];
      if (start >= end) {
        continue;
      }

      const chunk = this.text.slice(start, end);
      const activeAnnotations = this.annotations.filter(
        (annotation) =>
          annotation.startOffset < end && annotation.endOffset > start,
      );

      if (activeAnnotations.length === 0) {
        container.append(document.createTextNode(chunk));
        continue;
      }

      const topAnnotation = activeAnnotations[activeAnnotations.length - 1];
      const span = document.createElement('span');
      span.className = 'annotation-highlight';
      if (topAnnotation.id === this.activeAnnotationId) {
        span.classList.add('is-active');
      }
      span.dataset['annotationId'] = topAnnotation.id;
      span.style.backgroundColor = topAnnotation.color;
      span.style.borderBottomColor = topAnnotation.color;
      span.textContent = chunk;

      span.addEventListener('mouseenter', (event) => {
        this.annotationHover.emit({
          annotation: topAnnotation,
          x: event.clientX,
          y: event.clientY,
        });
      });

      span.addEventListener('mousemove', (event) => {
        this.annotationMove.emit({ x: event.clientX, y: event.clientY });
      });

      span.addEventListener('mouseleave', () => {
        this.annotationLeave.emit();
      });

      span.addEventListener('click', () => {
        this.annotationClick.emit(topAnnotation);
      });

      container.append(span);
    }
  }
}
