import { Injectable } from '@angular/core';
import { Annotation } from '../models/annotation.model';

@Injectable({ providedIn: 'root' })
export class AnnotationService {
  createAnnotation(params: {
    articleId: string;
    startOffset: number;
    endOffset: number;
    selectedText: string;
    color: string;
    comment: string;
  }): Annotation {
    return {
      id: crypto.randomUUID(),
      articleId: params.articleId,
      startOffset: params.startOffset,
      endOffset: params.endOffset,
      selectedText: params.selectedText,
      color: params.color,
      comment: params.comment.trim(),
    };
  }

  hasOverlap(
    candidate: Pick<Annotation, 'id' | 'startOffset' | 'endOffset'>,
    existing: Annotation[],
  ): boolean {
    return existing.some((annotation) => {
      if (annotation.id === candidate.id) {
        return false;
      }

      return (
        candidate.startOffset < annotation.endOffset &&
        candidate.endOffset > annotation.startOffset
      );
    });
  }

  remapForContentChange(
    oldContent: string,
    newContent: string,
    annotations: Annotation[],
  ): Annotation[] {
    if (oldContent === newContent) {
      return [...annotations];
    }

    const prefixLength = this.findCommonPrefix(oldContent, newContent);
    const suffixLength = this.findCommonSuffix(
      oldContent,
      newContent,
      prefixLength,
    );

    const oldChangedEnd = oldContent.length - suffixLength;
    const newChangedEnd = newContent.length - suffixLength;
    const delta = newChangedEnd - oldChangedEnd;

    const next: Annotation[] = [];

    for (const annotation of annotations) {
      const startsAfterChangedBlock = annotation.startOffset >= oldChangedEnd;
      const endsBeforeChangedBlock = annotation.endOffset <= prefixLength;
      const intersectsChangedBlock =
        !startsAfterChangedBlock && !endsBeforeChangedBlock;

      if (intersectsChangedBlock) {
        continue;
      }

      if (startsAfterChangedBlock) {
        const shiftedStart = annotation.startOffset + delta;
        const shiftedEnd = annotation.endOffset + delta;

        if (shiftedStart < 0 || shiftedEnd <= shiftedStart) {
          continue;
        }

        next.push({
          ...annotation,
          startOffset: shiftedStart,
          endOffset: shiftedEnd,
          selectedText: newContent.slice(shiftedStart, shiftedEnd),
        });
        continue;
      }

      next.push({
        ...annotation,
        selectedText: newContent.slice(
          annotation.startOffset,
          annotation.endOffset,
        ),
      });
    }

    return next;
  }

  private findCommonPrefix(a: string, b: string): number {
    const limit = Math.min(a.length, b.length);
    let index = 0;

    while (index < limit && a[index] === b[index]) {
      index += 1;
    }

    return index;
  }

  private findCommonSuffix(
    a: string,
    b: string,
    prefixLength: number,
  ): number {
    const max = Math.min(a.length, b.length) - prefixLength;
    let index = 0;

    while (
      index < max &&
      a[a.length - 1 - index] === b[b.length - 1 - index]
    ) {
      index += 1;
    }

    return index;
  }
}
