import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-annotation-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './annotation-editor.component.html',
  styleUrls: ['./annotation-editor.component.scss'],
})
export class AnnotationEditorComponent {
  @Input() x = 0;
  @Input() y = 0;
  @Input() visible = false;
  @Input() initialNote = '';
  @Input() initialColor = '#facc15';

  @Output() save = new EventEmitter<{ note: string; color: string }>();
  @Output() cancel = new EventEmitter<void>();

  note = '';
  color = '#facc15';
  colors = ['#facc15', '#4ade80', '#60a5fa', '#f472b6'];

  ngOnChanges() {
    this.note = this.initialNote;
    this.color = this.initialColor;
  }

  onSave() {
    this.save.emit({ note: this.note, color: this.color });
  }
  onCancel() {
    this.cancel.emit();
  }
}
