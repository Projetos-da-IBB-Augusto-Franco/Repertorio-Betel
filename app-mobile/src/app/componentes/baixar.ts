import { Component, computed, input, output, signal } from '@angular/core';
import { montar } from '../servicos/acordes';
import { avisar } from '../servicos/aviso';
import { Musica } from '../servicos/dados';
import { baixarPdf } from '../servicos/pdf';

@Component({
  selector: 'app-baixar',
  template: `
    <div class="fundo" (click)="fechar.emit()">
      <div class="folhinha" role="dialog" (click)="$event.stopPropagation()">
        <div class="titulo"><b>{{ pronto() ? 'PDF baixado' : 'Baixar em PDF' }}</b><button aria-label="Fechar" (click)="fechar.emit()">✕</button></div>
        <p><b>PDF</b> {{ arquivo() }}</p>
        <button class="opcao" (click)="pronto() ? fechar.emit() : gerar()">{{ pronto() ? 'Voltar à música' : 'Baixar PDF' }}</button>
      </div>
    </div>
  `,
})
export class Baixar {
  musica = input.required<Musica>();
  cifra = input(false);
  passos = input(0);
  fechar = output<void>();
  pronto = signal(false);
  arquivo = computed(() => `${this.musica().nome.replace(/[\\/:*?"<>|]/g, '')}-${this.cifra() ? 'cifra' : 'letra'}.pdf`);

  async gerar() {
    const m = this.musica();
    try {
      await baixarPdf(this.arquivo(), m.nome, m.letra, this.cifra() ? montar(m.cifra!, this.passos()) : undefined);
      this.pronto.set(true);
    } catch (erro) {
      console.error(erro);
      await avisar('Não foi possível gerar o PDF.');
    }
  }
}
