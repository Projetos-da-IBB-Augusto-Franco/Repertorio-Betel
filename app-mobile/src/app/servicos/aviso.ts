import { signal } from '@angular/core';

export const pedido = signal<{ texto: string; pergunta: boolean; responder: (sim: boolean) => void } | null>(null);

function abrir(texto: string, pergunta: boolean) {
  pedido()?.responder(false);
  return new Promise<boolean>((resolver) =>
    pedido.set({ texto, pergunta, responder: (sim) => { pedido.set(null); resolver(sim); } }));
}

export const avisar = (texto: string) => abrir(texto, false);
export const perguntar = (texto: string) => abrir(texto, true);
