import { Component, computed, input, output, signal } from '@angular/core';
import { criarConta, entrar, Musica, nomeConta, recuperarSenha, sair } from '../servicos/dados';
import { Controle } from './controle';
import { filtrar } from '../servicos/busca';
import { avisar, perguntar } from '../servicos/aviso';

// fora da classe para a tela continuar onde estava ao voltar de uma música
export const tela = signal<'' | 'tons' | 'controle'>('');
const busca = signal('');

@Component({
  selector: 'app-perfil',
  imports: [Controle],
  host: { '[class.centro]': '!logado()' },
  template: `
    @if (!logado()) {
      <div class="cartao">
        <h2>{{ criando() ? 'Criar conta' : 'Entrar' }}</h2>
        @if (criando()) { <label>Nome<input #nome placeholder="Seu nome" autocomplete="name" /></label> }
        <label>E-mail<input #email type="email" placeholder="Seu e-mail" autocomplete="email" /></label>
        <label>Senha<span class="senha"><input #senha [type]="ver() ? 'text' : 'password'" placeholder="Mínimo 6 caracteres" /><button type="button" class="olho" [attr.aria-label]="ver() ? 'Esconder senha' : 'Mostrar senha'" (click)="ver.set(!ver())"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>@if (ver()) {<path d="M3 3l18 18"/>}</svg></button></span></label>
        @if (criando()) { <label>Confirmar senha<span class="senha"><input #repetida [type]="ver() ? 'text' : 'password'" placeholder="Repita a senha" /><button type="button" class="olho" [attr.aria-label]="ver() ? 'Esconder senha' : 'Mostrar senha'" (click)="ver.set(!ver())"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>@if (ver()) {<path d="M3 3l18 18"/>}</svg></button></span></label> }
        @if (!criando()) { <button class="link direita" (click)="esqueci(email.value)">Esqueci a senha</button> }
        <button class="principal" (click)="enviar(email.value, senha.value)">{{ criando() ? 'Cadastrar' : 'Entrar' }}</button>
      </div>
      <button class="link" (click)="criando.set(!criando())">{{ criando() ? 'Já tenho conta' : 'Não tem conta? Cadastre-se' }}</button>
    } @else if (tela() === 'controle' && admin()) {
      <app-controle [musicas]="todas()" (abrir)="abrir.emit($event)" />
    } @else if (tela() === 'tons') {
      <input type="search" placeholder="Pesquisar nos meus tons" [value]="busca()" (input)="busca.set($any($event.target).value)" />
      @for (m of filtradas(); track m.id) {
        <button class="linha" (click)="abrir.emit(m)"><span>{{ m.nome }}</span><b>{{ tons()[m.id] }}</b></button>
      } @empty {
        <p>{{ salvas().length ? 'Nenhuma música encontrada.' : 'Abra uma cifra, escolha o tom e toque na estrela.' }}</p>
      }
    } @else {
      <h2 class="ola">Olá, @if (nome()) { <b class="nome">{{ primeiroNome() }}</b> } @else { bem-vindo }</h2>
      <button class="linha" (click)="ir('tons')"><span>★ Meus tons</span><b>{{ salvas().length }}</b></button>
      @if (admin()) { <button (click)="ir('controle')">Controle do repertório</button> }
      <button class="sair" (click)="confirmarSaida()">Sair</button>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 10px; }
    h2 { margin: 0; }
    :host.centro { justify-content: center; min-height: 100%; max-width: 420px; margin: 0 auto; }
    .ola { font-size: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-decoration: none; }
    .ola .nome { color: #043f6a; }
    input, button { font: inherit; padding: 14px; border-radius: 12px; border: 1px solid #ddd; background: #fff; color: inherit; }
    button { font-weight: 600; text-align: left; }
    .linha { display: flex; align-items: center; gap: 12px; }
    .linha span { flex: 1; }
    .linha b { min-width: 3em; text-align: right; color: #043f6a; }
    .senha { position: relative; display: flex; }
    .senha input { flex: 1; min-width: 0; padding-right: 48px; }
    .senha .olho { position: absolute; right: 2px; top: 0; bottom: 0; width: 44px; padding: 0; border: 0; background: none; text-align: center; color: #6b6b76; }
    .senha svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; vertical-align: middle; }
    .cartao { display: flex; flex-direction: column; gap: 14px; background: #fff; border: 1px solid #e6e6e6; border-radius: 16px; padding: 20px; }
    .cartao input { font-weight: 400; }
    label { display: flex; flex-direction: column; gap: 6px; font-weight: 600; }
    button.link { border: 0; background: none; color: #043f6a; text-align: center; padding: 8px; }
    button.direita { align-self: flex-end; padding: 0; }
    .sair { border-color: #b00020; color: #b00020; text-align: center; }
    .principal { background: #043f6a; color: #fff; text-align: center; }
  `,
})
export class Perfil {
  logado = input(false);
  admin = input(false);
  salvas = input<Musica[]>([]);
  tons = input<Record<number, string>>({});
  abrir = output<Musica>();
  criando = signal(false);
  tela = tela;
  todas = input<Musica[]>([]);
  busca = busca;
  ver = signal(false);
  nome = nomeConta;
  filtradas = computed(() => filtrar(this.salvas(), this.busca()));

  ir(destino: 'tons' | 'controle') {
    history.pushState(null, '');
    tela.set(destino);
  }

  async confirmarSaida() {
    if (await perguntar('Sair da sua conta?')) await sair();
  }

  primeiroNome() { return this.nome().trim().split(/\s+/)[0]; }

  private campo(dica: string) {
    return document.querySelector<HTMLInputElement>(`app-perfil input[placeholder="${dica}"]`)?.value ?? '';
  }

  async enviar(email: string, senha: string) {
    try {
      if (!this.criando()) return void (await entrar(email.trim(), senha));
      const nome = this.campo('Seu nome').trim();
      if (!nome) return void (await avisar('Digite seu nome.'));
      if (senha !== this.campo('Repita a senha')) return void (await avisar('As senhas não são iguais.'));
      await criarConta(nome, email.trim(), senha);
      this.criando.set(false);
    } catch (erro) {
      const codigo = (erro as { code?: string }).code;
      if (codigo === 'auth/email-already-in-use') await avisar('Esse e-mail já tem conta. Toque em "Já tenho conta" para entrar.');
      else if (codigo === 'auth/weak-password') await avisar('A senha precisa ter pelo menos 6 caracteres.');
      else await avisar(this.criando() ? 'Não foi possível criar a conta. Confira o e-mail e a senha.' : 'E-mail ou senha incorretos.');
    }
  }

  async esqueci(email: string) {
    if (!email.trim()) return void (await avisar('Digite seu e-mail no campo acima.'));
    await recuperarSenha(email.trim()).catch(() => {});
    await avisar('Se houver uma conta com esse e-mail, o link para trocar a senha foi enviado. Veja também o spam.');
  }
}
