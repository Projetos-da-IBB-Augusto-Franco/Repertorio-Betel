import { Component, input, output } from '@angular/core';
import { Musica } from './dados';

@Component({
  selector: 'app-editor',
  template: `
    <header>
      <button (click)="cancelar.emit()">‹ Voltar</button>
      <b>{{ musica() ? 'Editar música' : 'Adicionar música' }}</b>
    </header>
    <main>
      <label>Nome da música <input #nome [value]="musica()?.nome ?? ''" /></label>
      <label>Tom original <input #tom [value]="musica()?.tom ?? ''" /></label>
      <label>Letra (obrigatória) <textarea #letra rows="12" [value]="musica()?.letra ?? ''"></textarea></label>
      <label>Cifra (opcional) <textarea #cifra rows="8" class="cifra" [value]="musica()?.cifra ?? ''"></textarea></label>
      <button class="principal" (click)="enviar(nome.value, tom.value, letra.value, cifra.value)">Salvar música</button>
      @if (musica()) { <button class="perigo" (click)="confirmar()">Apagar música</button> }
    </main>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100dvh; }
    header { display: flex; gap: 12px; align-items: center; background: #043f6a; color: #fff; padding: 12px 16px; }
    header button { background: none; border: 0; color: inherit; font: inherit; min-height: 44px; }
    main { flex: 1; overflow: auto; padding: 16px; display: flex; flex-direction: column; gap: 14px; }
    label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; }
    input, textarea { font: inherit; font-weight: 400; padding: 12px; border: 1px solid #ccc; border-radius: 10px; }
    .cifra { font-family: monospace; white-space: pre; }
    main button { font: inherit; font-weight: 600; min-height: 48px; border-radius: 10px; flex-shrink: 0; }
    .principal { background: #043f6a; color: #fff; border: 0; }
    .perigo { background: #fff; color: #b00020; border: 1px solid #b00020; }
  `,
})
export class Editor {
  musica = input<Musica | null>(null);
  salvar = output<Omit<Musica, 'id'>>();
  apagar = output<void>();
  cancelar = output<void>();

  enviar(nome: string, tom: string, letra: string, cifra: string) {
    if (!nome.trim() || !letra.trim()) return alert('Preencha o nome e a letra.');
    this.salvar.emit({ nome: nome.trim(), tom: tom.trim(), letra, cifra });
  }

  confirmar() {
    if (confirm('Apagar esta música para todos?')) this.apagar.emit();
  }
}
