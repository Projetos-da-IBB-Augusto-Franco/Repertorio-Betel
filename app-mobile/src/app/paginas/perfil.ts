import { Component, computed, input, output, signal } from '@angular/core';
import { criarConta, entrar, Musica, nomeConta, recuperarSenha, sair } from '../servicos/dados';
import { avisar } from '../servicos/aviso';

const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-perfil',
  template: `
    @if (!logado()) {
      <h2>{{ criando() ? 'Criar conta' : 'Entrar' }}</h2>
      @if (criando()) { <input #nome placeholder="Seu nome" autocomplete="name" /> }
      <input #email type="email" placeholder="E-mail" autocomplete="email" />
      <input #senha type="password" placeholder="Senha (mínimo 6 caracteres)" />
      @if (criando()) { <input #repetida type="password" placeholder="Repita a senha" /> }
      <button class="principal" (click)="enviar(email.value, senha.value)">{{ criando() ? 'Cadastrar' : 'Entrar' }}</button>
      <button (click)="criando.set(!criando())">{{ criando() ? 'Já tenho conta' : 'Não tem conta? Cadastre-se' }}</button>
      @if (!criando()) { <button (click)="esqueci(email.value)">Esqueci a senha</button> }
    } @else if (vendoTons()) {
      <button (click)="vendoTons.set(false); busca.set('')">‹ Voltar</button>
      <h2>Meus tons</h2>
      <input type="search" placeholder="Pesquisar nos meus tons" (input)="busca.set($any($event.target).value)" />
      @for (m of filtradas(); track m.id) {
        <button (click)="abrir.emit(m)">{{ m.nome }} <b>{{ tons()[m.id] }}</b></button>
      } @empty {
        <p>{{ salvas().length ? 'Nenhuma música encontrada.' : 'Abra uma cifra, escolha o tom e toque na estrela.' }}</p>
      }
    } @else {
      <h2>Olá, {{ nome() || 'bem-vindo' }}</h2>
      <button (click)="vendoTons.set(true)">★ Meus tons <b>{{ salvas().length }}</b></button>
      <button (click)="sair()">Sair</button>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 10px; }
    h2 { margin: 0; }
    input, button { font: inherit; padding: 14px; border-radius: 12px; border: 1px solid #ddd; background: #fff; color: inherit; }
    button { font-weight: 600; text-align: left; }
    b { float: right; color: #043f6a; }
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
  vendoTons = signal(false);
  busca = signal('');
  nome = nomeConta;
  sair = sair;
  filtradas = computed(() => this.salvas().filter((m) => simples(m.nome).includes(simples(this.busca()))));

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
    } catch {
      await avisar(this.criando() ? 'Não foi possível criar a conta. Confira o e-mail e a senha.' : 'E-mail ou senha incorretos.');
    }
  }

  async esqueci(email: string) {
    if (!email.trim()) return void (await avisar('Digite seu e-mail no campo acima.'));
    await recuperarSenha(email.trim()).catch(() => {});
    await avisar('Se houver uma conta com esse e-mail, o link para trocar a senha foi enviado. Veja também o spam.');
  }
}
