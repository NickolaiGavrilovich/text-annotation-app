import { Injectable } from '@angular/core';

export interface SelectionResult {
  startOffset: number;
  endOffset: number;
  selectedText: string;
  rect: DOMRect;
}

@Injectable({ providedIn: 'root' })
export class SelectionService {
  getSelectionFromContainer(
    container: HTMLElement,
    fullText: string,
  ): SelectionResult | null {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      return null;
    }

    const range = selection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      return null;
    }

    const startOffset = this.calculateOffset(container, range.startContainer, range.startOffset);
    const endOffset = this.calculateOffset(container, range.endContainer, range.endOffset);
    if (startOffset === null || endOffset === null) {
      return null;
    }

    const normalizedStart = Math.max(0, Math.min(startOffset, endOffset));
    const normalizedEnd = Math.min(fullText.length, Math.max(startOffset, endOffset));

    if (normalizedStart === normalizedEnd) {
      return null;
    }

    const selectedText = fullText.slice(normalizedStart, normalizedEnd);
    if (!selectedText.trim()) {
      return null;
    }

    return {
      startOffset: normalizedStart,
      endOffset: normalizedEnd,
      selectedText,
      rect: range.getBoundingClientRect(),
    };
  }

  clearSelection(): void {
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
    }
  }

  private calculateOffset(
    container: HTMLElement,
    targetNode: Node,
    targetOffset: number,
  ): number | null {
    let offset = 0;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);

    while (walker.nextNode()) {
      const node = walker.currentNode;
      const textLength = node.textContent?.length ?? 0;

      if (node === targetNode) {
        return offset + Math.min(targetOffset, textLength);
      }

      offset += textLength;
    }

    return null;
  }
}
