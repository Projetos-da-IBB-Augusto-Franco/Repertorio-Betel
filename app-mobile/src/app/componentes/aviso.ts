import { Component } from '@angular/core';
import { pedido } from '../servicos/aviso';

@Component({
  selector: 'app-aviso',
  template: `
    @if (pedido(); as p) {
      <div class="fundo">
        <div class="folhinha" role="alertdialog">
          <p>{{ p.texto }}</p>
          <button class="opcao" (click)="p.responder(true)">{{ p.pergunta ? 'Sim' : 'OK' }}</button>
          @if (p.pergunta) { <button class="opcao" (click)="p.responder(false)">Não</button> }
        </div>
      </div>
    }
  `,
})
export class Aviso { pedido = pedido; }
