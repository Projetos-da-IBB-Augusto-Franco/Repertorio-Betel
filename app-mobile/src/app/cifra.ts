import { Component, computed, input, signal } from '@angular/core';
import { indice, montar, primeiroAcorde, TONS, transpor } from './acordes';

@Component({
  selector: 'app-cifra',
  template: `
    <div class="barra">
      <button class="tom" (click)="escolhendo.set(!escolhendo())">Tom: {{ atual() }}</button>
      <button (click)="mudar(-1)">−½</button>
      <button (click)="mudar(1)">+½</button>
    </div>
    @if (escolhendo()) {
      <div class="grade">
        @for (t of tons; track t) {
          <button [class.ativo]="atual().startsWith(t) && raiz(atual()) === t" (click)="escolher(t)">{{ t }}</button>
        }
      </div>
      <button (click)="passos.set(0); escolhendo.set(false)">Voltar ao original ({{ original() }})</button>
    }
    <div class="folha">
      @for (linha of linhas(); track $index) {
        <div class="linha">
          @for (t of linha; track $index) {
            <span><b>{{ t.acorde }}</b><span>{{ t.texto }}</span></span>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .barra { display: flex; gap: 8px; margin-bottom: 8px; }
    .tom { margin-right: auto; }
    button { font: inherit; font-weight: 600; min-height: 44px; min-width: 56px; background: #fff;
             border: 1px solid #ddd; border-radius: 10px; }
    .grade { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 8px; }
    .ativo { background: #ebe8fd; color: #043f6a; }
    .folha { background: #fff; border-radius: 12px; padding: 16px; margin-top: 8px; }
    .linha { display: flex; flex-wrap: wrap; align-items: flex-end; }
    .linha > span { display: flex; flex-direction: column; white-space: pre; }
    b { color: #f00; min-height: 0; padding-right: .4em; }
    b:empty { padding: 0; }
  `,
})
export class Cifra {
  texto = input.required<string>();
  tom = input<string | undefined>('');
  passos = signal(0);
  escolhendo = signal(false);
  tons = TONS;

  original = computed(() => this.tom()?.trim() || primeiroAcorde(this.texto()).match(/^[A-G][#b]?m?(?!aj)/)?.[0] || 'C');
  atual = computed(() => transpor(this.original(), this.passos()));
  linhas = computed(() => montar(this.texto(), this.passos()));

  raiz(tom: string) { return TONS[indice(tom.match(/^[A-G][#b]?/)?.[0] ?? 'C')]; }

  mudar(n: number) { this.passos.update((p) => (p + n) % 12); }

  escolher(t: string) {
    this.passos.set(indice(t) - indice(this.raiz(this.original())));
    this.escolhendo.set(false);
  }
}
