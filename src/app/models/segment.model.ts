import { Annotation } from './annotation.model';

export interface Segment {
  startOffset: number;
  endOffset: number;
  text: string;
  annotations: Annotation[];
}
