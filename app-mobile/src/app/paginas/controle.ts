import { Component, computed, input, output, signal } from '@angular/core';
import { filtrar, normalizar } from '../servicos/busca';
import { Musica } from '../servicos/dados';

// fora da classe para continuar na mesma lista ao voltar de uma música
const aba = signal<'cifra' | 'repetidas'>('cifra');
const busca = signal('');

@Component({
  selector: 'app-controle',
  template: `
    <div class="cartoes">
      <div><b>{{ musicas().length }}</b>músicas</div>
      <button [class.ativo]="aba() === 'cifra'" (click)="aba.set('cifra')"><b>{{ semCifra().length }}</b>sem cifra</button>
      <button [class.ativo]="aba() === 'repetidas'" (click)="aba.set('repetidas')"><b>{{ repetidas().length }}</b>com nome repetido</button>
    </div>
    <p>{{ musicas().length - semCifra().length }} já têm cifra ({{ porcentagem() }}%)</p>
    <input type="search" placeholder="Pesquisar nesta lista" [value]="busca()" (input)="busca.set($any($event.target).value)" />
    @for (m of lista(); track m.id) {
      <button class="musica" (click)="abrir.emit(m)">{{ m.nome }}</button>
    } @empty { <p>Nada por aqui.</p> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 8px; }
    p { margin: 4px 0; }
    button, input, .cartoes div { font: inherit; border: 1px solid #ddd; border-radius: 12px; background: #fff; color: inherit; padding: 14px; }
    .cartoes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .cartoes > * { text-align: center; padding: 12px 4px; font-size: 14px; }
    .cartoes b { display: block; font-size: 24px; color: #043f6a; }
    .cartoes .ativo { border-color: #043f6a; background: #ebe8fd; }
    .musica { text-align: left; font-weight: 600; }
  `,
})
export class Controle {
  musicas = input<Musica[]>([]);
  abrir = output<Musica>();
  aba = aba;
  busca = busca;
  semCifra = computed(() => this.musicas().filter((m) => !m.cifra?.trim()));
  porcentagem = computed(() => Math.round(100 * (1 - this.semCifra().length / (this.musicas().length || 1))));
  repetidas = computed(() => {
    const vezes = new Map<string, number>();
    for (const m of this.musicas()) vezes.set(normalizar(m.nome), (vezes.get(normalizar(m.nome)) ?? 0) + 1);
    return this.musicas().filter((m) => vezes.get(normalizar(m.nome))! > 1);
  });
  lista = computed(() => filtrar(aba() === 'cifra' ? this.semCifra() : this.repetidas(), busca()));
}
