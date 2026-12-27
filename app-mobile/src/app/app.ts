import { Component, computed, signal } from '@angular/core';
import { entrar, gravar, ler, Musica, observarAdmin, sair, sincronizar } from './dados';
import { Editor } from './editor';
import { Cifra } from './cifra';

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-root',
  imports: [Editor, Cifra],
  host: { '(window:popstate)': 'fechar()' },
  template: `
    @if (editando(); as e) {
      <app-editor [musica]="e === 'nova' ? null : e" (salvar)="salvar($event)"
                  (apagar)="apagar()" (cancelar)="voltar()" />
    } @else if (aberta(); as m) {
      <header>
        <button aria-label="Voltar" (click)="voltar()">‹</button>
        <span>
          @if (m.cifra?.trim()) {
            <button (click)="verCifra.set(!verCifra())">{{ verCifra() ? 'Letra' : 'Cifra' }}</button>
          }
          @if (admin()) { <button (click)="editar(m)">Editar</button> }
          <button aria-label="Diminuir letra" (click)="ajustar(-2)">A−</button>
          <button aria-label="Aumentar letra" (click)="ajustar(2)">A+</button>
        </span>
      </header>
      <main>
        <h2>{{ m.nome }}</h2>
        @if (verCifra() && m.cifra?.trim()) {
          <app-cifra [texto]="m.cifra!" [tom]="m.tom" [style.font-size.px]="tamanho()" />
        } @else {
          <article [style.font-size.px]="tamanho()">{{ m.letra }}</article>
        }
      </main>
    } @else {
      <header><b>{{ aba() === 'inicio' ? 'Repertório Betel' : aba() === 'busca' ? 'Pesquisar' : 'Perfil' }}</b></header>
      <main>
        @if (aba() === 'perfil') {
          @if (logado()) {
            <p>{{ admin() ? 'Você é admin.' : 'Esta conta não é de admin.' }}</p>
            <button class="musica" (click)="sair()">Sair</button>
          } @else {
            <input #email type="email" placeholder="E-mail" />
            <input #senha type="password" placeholder="Senha" (keyup.enter)="login(email.value, senha.value)" />
            <button class="musica" (click)="login(email.value, senha.value)">Entrar</button>
            <p>{{ erroLogin() }}</p>
          }
        } @else if (aba() === 'busca') {
          <input type="search" placeholder="Buscar por nome ou trecho" [value]="busca()"
                 (input)="busca.set($any($event.target).value)" />
        } @else {
          <h2>Início</h2>
          @if (admin()) { <button class="musica" (click)="editar('nova')">+ Adicionar nova música</button> }
          <h3>Visto recentemente</h3>
        }
        @if (aviso()) { <p>{{ aviso() }}</p> }
        @for (m of lista(); track m.id) {
          <button class="musica" (click)="abrir(m)"><i>♫</i><span>{{ m.nome }}</span>›</button>
        } @empty {
          @if (!aviso() && aba() !== 'perfil') {
            @if (aba() === 'busca') { <p>Nenhuma música encontrada.</p> }
            @else { <button class="musica" (click)="aba.set('busca')">Buscar música</button> }
          }
        }
      </main>
      <nav>
        <button [class.ativa]="aba() === 'busca'" (click)="aba.set('busca')">Pesquisar</button>
        <button [class.ativa]="aba() === 'inicio'" (click)="aba.set('inicio')">Início</button>
        <button [class.ativa]="aba() === 'perfil'" (click)="aba.set('perfil')">Perfil</button>
      </nav>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100dvh; background: #f6f6f6; color: #191528;
            font-family: Inter, system-ui, sans-serif; }
    header, nav { display: flex; justify-content: space-between; align-items: center; background: #043f6a;
                  color: #fff; padding: 12px 16px; min-height: 44px; }
    header b { font-size: 20px; }
    nav { justify-content: space-around; }
    button { font: inherit; border: 0; cursor: pointer; }
    header button, nav button { background: none; color: inherit; min-width: 44px; min-height: 44px;
                                border-radius: 22px; padding: 0 16px; font-weight: 600; }
    nav .ativa { background: #fff; color: #043f6a; }
    main { flex: 1; overflow: auto; padding: 16px; }
    h2 { margin: 0 0 12px; text-decoration: underline; }
    input:not([type=search]) { display: block; }
    input { box-sizing: border-box; width: 100%; font: inherit; padding: 12px; margin-bottom: 8px;
            border: 1px solid #ddd; border-radius: 10px; }
    .musica { display: flex; gap: 12px; align-items: center; width: 100%; text-align: left; background: #fff;
              border: 1px solid #e6e6e6; border-radius: 12px; padding: 12px; margin-bottom: 8px; font-weight: 600; }
    .musica span { flex: 1; }
    i { background: #ebe8fd; color: #043f6a; border-radius: 8px; padding: 6px 10px; font-style: normal; }
    article { white-space: pre-wrap; background: #fff; border-radius: 12px; padding: 16px; line-height: 1.7; }
  `,
})
export class App {
  aba = signal<'inicio' | 'busca' | 'perfil'>('inicio');
  editando = signal<Musica | 'nova' | null>(null);
  admin = signal(false);
  logado = signal(false);
  erroLogin = signal('');
  sair = sair;
  busca = signal('');
  aviso = signal('Carregando...');
  tamanho = signal(18);
  verCifra = signal(false);
  aberta = signal<Musica | null>(null);
  musicas = signal<Musica[]>([]);
  recentes = signal<number[]>(ler<number>('recentes'));

  lista = computed(() => {
    if (this.aba() === 'perfil') return [];
    if (this.aba() === 'inicio') {
      return this.recentes().flatMap((id) => this.musicas().filter((m) => m.id === id));
    }
    const termo = semAcento(this.busca().trim());
    return this.musicas().filter((m) => semAcento(m.nome + ' ' + m.letra).includes(termo));
  });

  constructor() {
    this.carregar();
    observarAdmin((admin, logado) => { this.admin.set(admin); this.logado.set(logado); });
  }

  abrir(m: Musica) {
    this.recentes.set([m.id, ...this.recentes().filter((id) => id !== m.id)].slice(0, 8));
    localStorage.setItem('recentes', JSON.stringify(this.recentes()));
    history.pushState(null, '');
    this.verCifra.set(false);
    this.aberta.set(m);
  }

  editar(m: Musica | 'nova') { history.pushState(null, ''); this.editando.set(m); }

  voltar() { history.back(); }

  fechar() {
    if (this.editando()) this.editando.set(null);
    else this.aberta.set(null);
  }

  ajustar(passo: number) { this.tamanho.update((t) => Math.min(32, Math.max(14, t + passo))); }

  async login(email: string, senha: string) {
    this.erroLogin.set('');
    await entrar(email.trim(), senha).catch(() => this.erroLogin.set('E-mail ou senha incorretos.'));
  }

  async salvar(campos: Omit<Musica, 'id'>) {
    const e = this.editando();
    const m: Musica = { ...campos, id: e && e !== 'nova' ? e.id : Date.now() };
    if (!(await this.enviar(m))) return;
    if (this.aberta()) this.aberta.set(m);
    this.voltar();
  }

  async apagar() {
    const e = this.editando();
    if (!e || e === 'nova' || !(await this.enviar({ ...e, apagada: true }))) return;
    this.aberta.set(null);
    history.go(-2);
  }

  async enviar(m: Musica): Promise<boolean> {
    if (!navigator.onLine) { alert('Sem internet. Conecte para salvar.'); return false; }
    try {
      await gravar(m);
      await this.carregar();
      return true;
    } catch (erro) {
      console.error(erro);
      alert('Não foi possível salvar.');
      return false;
    }
  }

  mostrar(lista: Musica[]) {
    this.musicas.set([...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
    if (lista.length) this.aviso.set('');
  }

  async carregar() {
    this.mostrar(ler<Musica>('musicas'));
    try {
      this.mostrar(await sincronizar());
      this.aviso.set('');
    } catch (erro) {
      console.error(erro);
      if (!this.musicas().length) this.aviso.set('Não foi possível carregar as músicas.');
    }
  }
}