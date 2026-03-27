import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly prefix = 'text-annotation-app';

  getItem<T>(key: string, fallback: T): T {
    const raw = localStorage.getItem(this.scopedKey(key));

    if (!raw) {
      return fallback;
    }

    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  setItem<T>(key: string, value: T): void {
    localStorage.setItem(this.scopedKey(key), JSON.stringify(value));
  }

  removeItem(key: string): void {
    localStorage.removeItem(this.scopedKey(key));
  }

  private scopedKey(key: string): string {
    return `${this.prefix}:${key}`;
  }
}
