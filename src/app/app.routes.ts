import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'articles',
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./components/article-viewer/article-viewer.component').then(
            (m) => m.ArticleViewerComponent,
          ),
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./components/article-editor/article-editor.component').then(
            (m) => m.ArticleEditorComponent,
          ),
      },
      {
        path: ':id/view',
        loadComponent: () =>
          import('./components/article-viewer/article-viewer.component').then(
            (m) => m.ArticleViewerComponent,
          ),
      },
      {
        path: ':id/edit',
        loadComponent: () =>
          import('./components/article-editor/article-editor.component').then(
            (m) => m.ArticleEditorComponent,
          ),
      },
    ],
  },
  { path: '', pathMatch: 'full', redirectTo: 'articles' },
  { path: '**', redirectTo: 'articles' },
];
