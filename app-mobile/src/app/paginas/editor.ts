import { afterNextRender, Component, ElementRef, inject, input, output } from '@angular/core';
import { Musica } from '../servicos/dados';
import { TONS } from '../servicos/acordes';
import { avisar, perguntar } from '../servicos/aviso';

@Component({
  selector: 'app-editor',
  template: `
    <header>
      <button class="icone" aria-label="Voltar" (click)="cancelar.emit()"><svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z"/></svg></button>
      <b>{{ musica() ? 'Editar música' : 'Adicionar música' }}</b>
    </header>
    <main>
      <label>Nome da música <input #nome [value]="musica()?.nome ?? ''" /></label>
      <label>Tom original 
        <select #tom>
          <option value="">Automático (primeiro acorde)</option>
          @for (t of tons; track t) { <option [value]="t" [selected]="t === tomAtual()">{{ t }}</option> }
        </select>
      </label>
      <label>Letra (obrigatória) <textarea #letra rows="6" (input)="crescer(letra)" [value]="musica()?.letra ?? ''"></textarea></label>
      <label>Cifra (opcional) <textarea #cifra rows="6" wrap="off" (input)="crescer(cifra)" class="cifra" [value]="musica()?.cifra ?? ''"></textarea></label>
      <button class="principal" (click)="enviar(nome.value, tom.value, letra.value, cifra.value)">Salvar música</button>
      <button (click)="cancelar.emit()">Cancelar</button>
      @if (musica()) { <button class="perigo" (click)="confirmar()">Apagar música</button> }
    </main>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100dvh; }
    header { display: flex; gap: 12px; align-items: center; background: #043f6a; color: #fff; padding: 12px 16px; }
    header button { background: none; border: 0; color: inherit; width: 52px; height: 52px; padding: 0; margin-left: -8px; }
    header svg { width: 30px; height: 30px; fill: currentColor; }
    main { flex: 1; overflow: auto; padding: 16px; display: flex; flex-direction: column; gap: 14px; }
    label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; }
    input, textarea { font: inherit; font-weight: 400; padding: 12px; border: 1px solid #ccc; border-radius: 10px; }
    textarea { box-sizing: border-box; width: 100%; resize: vertical; flex-shrink: 0; }
    select { font: inherit; padding: 12px; border: 1px solid #ccc; border-radius: 10px; background: #fff; }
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

  tons = [...TONS, 'Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];
  private el: HTMLElement = inject(ElementRef).nativeElement;
  private inicial = '';

  constructor() {
    afterNextRender(() => {
      Array.from(this.el.querySelectorAll('textarea')).forEach((t) => this.crescer(t));
      this.inicial = this.valores();
    });
  }

  tomAtual() {
    const t = this.musica()?.tom?.trim() ?? '';
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  crescer(t: HTMLTextAreaElement) {
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + (t.offsetHeight - t.clientHeight) + 'px';
  }

  mudou() { return this.valores() !== this.inicial; }

  private valores() {
    return JSON.stringify(Array.from(this.el.querySelectorAll<HTMLInputElement>('input, select, textarea')).map((c) => c.value));
  }

  enviar(nome: string, tom: string, letra: string, cifra: string) {
    if (!nome.trim() || !letra.trim()) return void avisar('Preencha o nome e a letra.');
    this.salvar.emit({ nome: nome.trim(), tom: tom.trim(), letra, cifra });
  }

  async confirmar() {
    if (await perguntar('Apagar esta música para todos?')) this.apagar.emit();
  }
}
