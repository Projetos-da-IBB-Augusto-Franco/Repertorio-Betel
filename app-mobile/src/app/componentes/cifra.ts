import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { indice, montar, primeiroAcorde, TONS, transpor } from '../servicos/acordes';

@Component({
  selector: 'app-cifra',
  template: `
    <div class="barra">
      <span class="tom">
        <button (click)="escolhendo.set(true)">Tom: {{ atual() }}</button>
        <button class="estrela" [class.salvo]="atual() === tomSalvo()" [attr.aria-label]="atual() === tomSalvo() ? 'Remover tom salvo' : 'Salvar meu tom'"
                (click)="guardar.emit(atual() === tomSalvo() ? '' : atual())">★</button>
      </span>
      <button (click)="mudar(-1)">−½</button>
      <button (click)="mudar(1)">+½</button>
    </div>
    @if (escolhendo()) {
      <div class="fundo" (click)="escolhendo.set(false)">
        <div class="folhinha" role="dialog" aria-label="Escolher tom" (click)="$event.stopPropagation()">
          <div class="titulo"><b class="t">Escolher tom</b><button aria-label="Fechar" (click)="escolhendo.set(false)">✕</button></div>
          <div class="grade">
            @for (t of tons; track t) {
              <button [class.ativo]="raiz(atual()) === t" (click)="escolher(t)">{{ t }}{{ menor() ? 'm' : '' }}</button>
            }
          </div>
          <button (click)="passos.set(0); escolhendo.set(false)">Voltar ao original ({{ original() }})</button>
        </div>
      </div>
    }
    <ng-content />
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
    .barra { display: flex; gap: 8px; margin: -16px -16px 16px; padding: 10px 16px; background: #fff; }
    .tom { margin-right: auto; display: flex; }
    .tom button:first-child { border-radius: 10px 0 0 10px; }
    .tom button:last-child { border-radius: 0 10px 10px 0; border-left: 0; }
    .estrela { color: #ccc; font-size: 22px; }
    .salvo { color: #f5c33b; }
    button { font: inherit; font-weight: 600; min-height: 44px; min-width: 56px; background: #fff;
             border: 1px solid #ddd; border-radius: 10px; }
    .grade { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 8px; }
    .t { color: inherit; }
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
  tomSalvo = input<string | undefined>('');
  guardar = output<string>();
  passos = linkedSignal(() => {
    const salvo = this.tomSalvo();
    return salvo ? indice(this.raiz(salvo)) - indice(this.raiz(this.original())) : 0;
  });
  escolhendo = signal(false);
  tons = TONS;

  original = computed(() => this.tom()?.trim() || primeiroAcorde(this.texto()).match(/^[A-G][#b]?m?(?!aj)/)?.[0] || 'C');
  atual = computed(() => transpor(this.original(), this.passos()));
  linhas = computed(() => montar(this.texto(), this.passos()));

  menor = computed(() => /^[A-G][#b]?m(?!aj)/.test(this.original()));

  raiz(tom: string) { return TONS[indice(tom.match(/^[A-G][#b]?/)?.[0] ?? 'C')]; }

  mudar(n: number) { this.passos.update((p) => (p + n) % 12); }

  escolher(t: string) {
    this.passos.set(indice(t) - indice(this.raiz(this.original())));
    this.escolhendo.set(false);
  }
}
