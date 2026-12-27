import { Component, computed, signal, viewChild } from '@angular/core';
import { gravar, guardarTom, ler, Musica, observarConta, sincronizar } from './servicos/dados';
import { avisar, perguntar } from './servicos/aviso';
import { Editor } from './paginas/editor';
import { filtrar, normalizar } from './servicos/busca';
import { Perfil, tela } from './paginas/perfil';
import { Cifra } from './componentes/cifra';
import { Baixar } from './componentes/baixar';
import { Aviso } from './componentes/aviso';


@Component({
  selector: 'app-root',
  imports: [Editor, Cifra, Perfil, Aviso, Baixar],
  host: { '(window:popstate)': 'fechar()' },
  template: `
    <app-aviso />
    @if (editando(); as e) {
      <app-editor [musica]="e === 'nova' ? null : e" (salvar)="salvar($event)"
                  (apagar)="apagar()" (cancelar)="voltar()" />
    } @else if (aberta(); as m) {
      <header>
        <button aria-label="Voltar" (click)="voltar()" class="icone"><svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z"/></svg></button>
        <span>
          @if (m.cifra?.trim()) {
            <button class="chip" (click)="verCifra.set(!verCifra())">{{ verCifra() ? 'Letra' : 'Cifra' }}</button>
          }
          <button aria-label="Baixar em PDF" (click)="baixando.set(true)" class="icone"><svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5zM19 9h-4V3H9v6H5l7 7z"/></svg></button>
          <button aria-label="Opções de leitura" (click)="opcoes.set(true)" class="icone"><svg viewBox="0 0 24 24"><path d="M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg></button>
        </span>
      </header>
      @if (opcoes()) {
        <div class="fundo" (click)="opcoes.set(false)">
          <div class="folhinha" role="dialog" aria-label="Opções de leitura" (click)="$event.stopPropagation()">
            <div class="titulo"><b>Opções de leitura</b><button aria-label="Fechar" (click)="opcoes.set(false)">✕</button></div>
            @if (admin()) { <button class="opcao" (click)="opcoes.set(false); editar(m)">✎ Editar música</button> }
            <button class="opcao" (click)="ajustar(2)">+ Aumentar letra</button>
            <button class="opcao" (click)="ajustar(-2)">− Diminuir letra</button>
          </div>
        </div>
      }
      @if (baixando()) {
        <app-baixar [musica]="m" [cifra]="verCifra() && !!m.cifra?.trim()" [passos]="leitorCifra()?.passos() ?? 0" (fechar)="baixando.set(false)" />
      }
      <main>
        @if (verCifra() && m.cifra?.trim()) {
          <app-cifra [texto]="m.cifra!" [tom]="m.tom" [style.font-size.px]="tamanho()"
                     [tomSalvo]="tons()[m.id]" (guardar)="salvarTom(m.id, $event)">
            <h2>{{ m.nome }}</h2>
          </app-cifra>
        } @else {
          <h2>{{ m.nome }}</h2>
          <article [style.font-size.px]="tamanho()">{{ m.letra }}</article>
        }
      </main>
    } @else {
      <header>@if (aba() === 'perfil' && tela() && logado()) {
          <button class="icone" aria-label="Voltar" (click)="voltar()"><svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z"/></svg></button>
        }
        <b>{{ aba() === 'perfil' && tela() && logado() ? titulos[tela()] : aba() === 'inicio' ? 'Repertório Betel' : aba() === 'busca' ? 'Pesquisar' : 'Perfil' }}</b><img src="logo-branca.svg" alt="" width="40" height="40" /></header>
      <main>
        @if (aba() === 'perfil') {
          <app-perfil [logado]="logado()" [admin]="admin()" [salvas]="salvas()" [tons]="tons()" (abrir)="abrir($event, true)" [todas]="musicas()" />
        } @else if (aba() === 'busca') {
          <input type="search" placeholder="Buscar por nome ou trecho" [value]="busca()"
                 (input)="busca.set($any($event.target).value)" />
        } @else {
          <h2 class="limpo">Início</h2>
          @if (admin()) { <button class="musica principal" (click)="editar('nova')">+ Adicionar nova música</button> }
          <div class="subtitulo">
            <h3>Visto recentemente</h3>
            @if (recentes().length) {
              <button aria-label="Apagar vistos recentemente" (click)="limparRecentes()"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z"/></svg></button>
            }
          </div>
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
        <button [class.ativa]="aba() === 'busca'" (click)="aba.set('busca')" aria-label="Pesquisar"><svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 13.700 14.400l.300.300v.800l5 5 1.500-1.500zm-6 0a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9z"/></svg></button>
        <button [class.ativa]="aba() === 'inicio'" (click)="aba.set('inicio')" aria-label="Início"><svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg></button>
        <button [class.ativa]="aba() === 'perfil'" (click)="aba.set('perfil')" aria-label="Perfil"><svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-2.700 0-8 1.300-8 4v2h16v-2c0-2.700-5.300-4-8-4z"/></svg></button>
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
    nav .ativa { background: #043f6a; color: #fff; }
    nav { background: #fff; color: #043f6a; }
    nav button { min-width: 72px; }
    nav svg { width: 26px; height: 26px; fill: currentColor; vertical-align: middle; }
    .chip { background: #ebe8fd; color: #043f6a; border-radius: 10px; }
    main { flex: 1; overflow: auto; padding: 16px; }
    h2 { margin: 0 0 12px; text-decoration: underline; }
    input:not([type=search]) { display: block; }
    input { box-sizing: border-box; width: 100%; font: inherit; padding: 12px; margin-bottom: 8px;
            border: 1px solid #ddd; border-radius: 10px; }
    .musica { display: flex; gap: 12px; align-items: center; width: 100%; text-align: left; background: #fff;
              border: 1px solid #e6e6e6; border-radius: 12px; padding: 12px; margin-bottom: 8px; font-weight: 600; }
    .musica span { flex: 1; }
    i { background: #ebe8fd; color: #043f6a; border-radius: 8px; padding: 6px 10px; font-style: normal; }
    header span { display: flex; align-items: center; gap: 4px; }
    header button.icone { width: 52px; height: 52px; padding: 0; }
    .icone svg { width: 30px; height: 30px; fill: currentColor; vertical-align: middle; }
    header button.chip { background: #ebe8fd; color: #043f6a; border-radius: 12px; margin-right: 4px; }
    h2.limpo { text-decoration: none; }
    .musica.principal { background: #043f6a; color: #fff; justify-content: center; }
    .subtitulo { display: flex; justify-content: space-between; align-items: center; }
    .subtitulo button { width: 32px; height: 32px; padding: 0; background: none; color: #8a8a93; }
    .subtitulo svg { fill: currentColor; vertical-align: middle; }
    article { white-space: pre-wrap; background: #fff; border-radius: 12px; padding: 16px; line-height: 1.7; }
  `,
})
export class App {
  aba = signal<'inicio' | 'busca' | 'perfil'>('inicio');
  editando = signal<Musica | 'nova' | null>(null);
  admin = signal(false);
  logado = signal(false);
  busca = signal('');
  aviso = signal('Carregando...');
  tamanho = signal(Number(localStorage.getItem('tamanho')) || 17);
  tons = signal<Record<number, string>>({});
  salvas = computed(() => this.musicas().filter((m) => this.tons()[m.id]));
  opcoes = signal(false);
  tela = tela;
  titulos = { '': 'Perfil', tons: 'Meus tons', controle: 'Controle' };
  baixando = signal(false);
  leitorCifra = viewChild(Cifra);
  editor = viewChild(Editor);
  private semPerguntar = false;
  verCifra = signal(false);
  aberta = signal<Musica | null>(null);
  musicas = signal<Musica[]>([]);
  recentes = signal<number[]>(ler<number>('recentes'));

  lista = computed(() => {
    if (this.aba() === 'perfil') return [];
    if (this.aba() === 'inicio') {
      return this.recentes().flatMap((id) => this.musicas().filter((m) => m.id === id));
    }
    return filtrar(this.musicas(), this.busca());
  });

  constructor() {
    this.carregar();
    observarConta((admin, logado, tons) => { this.admin.set(admin); this.logado.set(logado); this.tons.set(tons); });
  }

  abrir(m: Musica, naCifra = false) {
    this.recentes.set([m.id, ...this.recentes().filter((id) => id !== m.id)].slice(0, 8));
    localStorage.setItem('recentes', JSON.stringify(this.recentes()));
    history.pushState(null, '');
    this.verCifra.set(naCifra);
    this.aberta.set(m);
  }

  editar(m: Musica | 'nova') { history.pushState(null, ''); this.editando.set(m); }

  async limparRecentes() {
    if (!(await perguntar('Apagar a lista de vistos recentemente?'))) return;
    this.recentes.set([]);
    localStorage.removeItem('recentes');
  }

  voltar() { history.back(); }

  fechar() {
    this.opcoes.set(false);
    this.baixando.set(false);
    if (!this.editando()) return this.aberta() ? this.aberta.set(null) : tela.set('');
    if (!this.semPerguntar && this.editor()?.mudou()) {
      history.pushState(null, '');
      perguntar('Há alterações não salvas. Descartar?').then((sim) => {
        if (sim) { this.semPerguntar = true; this.voltar(); }
      });
      return;
    }
    this.semPerguntar = false;
    this.editando.set(null);
  }

  ajustar(passo: number) {
    this.tamanho.update((t) => Math.min(32, Math.max(10, t + passo)));
    localStorage.setItem('tamanho', String(this.tamanho()));
  }

  async salvarTom(id: number, tom: string) {
    if (!this.logado()) { await avisar('Entre na aba Perfil para salvar o seu tom.'); return; }
    if (!navigator.onLine) { await avisar('Sem internet. Conecte para salvar.'); return; }
    try {
      await guardarTom(id, tom);
      const tons = { ...this.tons() };
      if (tom) tons[id] = tom; else delete tons[id];
      this.tons.set(tons);
      localStorage.setItem('tons', JSON.stringify(tons));
    } catch {
      await avisar('Não foi possível salvar o tom.');
    }
  }

  async salvar(campos: Omit<Musica, 'id'>) {
    const e = this.editando();
    const m: Musica = { ...campos, id: e && e !== 'nova' ? e.id : Date.now() };
    const igual = this.musicas().find((x) => x.id !== m.id && normalizar(x.nome) === normalizar(m.nome));
    if (igual && !(await perguntar(`Já existe uma música chamada "${igual.nome}". Salvar mesmo assim?`))) return;
    if (!(await this.enviar(m))) return;
    if (this.aberta()) this.aberta.set(m);
    this.semPerguntar = true;
    this.voltar();
  }

  async apagar() {
    const e = this.editando();
    if (!e || e === 'nova' || !(await this.enviar({ ...e, apagada: true }))) return;
    this.aberta.set(null);
    this.semPerguntar = true;
    history.go(-2);
  }

  async enviar(m: Musica): Promise<boolean> {
    if (!navigator.onLine) { avisar('Sem internet. Conecte para salvar.'); return false; }
    try {
      await gravar(m);
      await this.carregar();
      return true;
    } catch (erro) {
      console.error(erro);
      avisar('Não foi possível salvar.');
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
