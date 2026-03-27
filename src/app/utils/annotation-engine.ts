import { Segment } from '../models/segment.model';
import { Annotation } from '../models/annotation.model';

export function buildSegments(
  text: string,
  annotations: Annotation[],
): Segment[] {
  if (!annotations || annotations.length === 0) {
    return [{ startOffset: 0, endOffset: text.length, text, annotations: [] }];
  }

  const sorted = [...annotations].sort((a, b) => a.startOffset - b.startOffset);
  const segments: Segment[] = [];
  let cursor = 0;

  for (const ann of sorted) {
    if (ann.startOffset > cursor) {
      segments.push({
        startOffset: cursor,
        endOffset: ann.startOffset,
        text: text.slice(cursor, ann.startOffset),
        annotations: [],
      });
    }

    segments.push({
      startOffset: ann.startOffset,
      endOffset: ann.endOffset,
      text: text.slice(ann.startOffset, ann.endOffset),
      annotations: [ann],
    });

    cursor = ann.endOffset;
  }

  if (cursor < text.length) {
    segments.push({
      startOffset: cursor,
      endOffset: text.length,
      text: text.slice(cursor),
      annotations: [],
    });
  }

  return segments;
}
