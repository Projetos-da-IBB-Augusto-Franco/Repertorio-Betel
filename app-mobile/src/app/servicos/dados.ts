import { signal } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendPasswordResetEmail, updateProfile, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, query, serverTimestamp, setDoc,
         Timestamp, where } from 'firebase/firestore';
import { firebaseConfig } from './firebase-config';

export interface Musica { id: number; nome: string; letra: string; tom?: string; cifra?: string; apagada?: boolean; }

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export const ler = <T>(chave: string): T[] => JSON.parse(localStorage.getItem(chave) ?? '[]');

// Primeira vez baixa tudo; depois, só o que mudou. Apagadas ficam marcadas para todos saberem.
export async function sincronizar(): Promise<Musica[]> {
  const locais = new Map(ler<Musica>('musicas').map((m) => [m.id, m]));
  let ultima = Number(localStorage.getItem('ultima') ?? 0);
  // primeira abertura: usa as letras que vieram junto com o app, sem gastar leituras
  if (!locais.size) {
    const semente = await fetch('musicas.json').then((r) => r.json()).catch(() => null);
    for (const m of (semente?.musicas ?? []) as Musica[]) locais.set(m.id, m);
    ultima = semente?.ultima ?? ultima;
  }
  const todas = collection(db, 'musicas');
  const dados = await getDocs(
    locais.size ? query(todas, where('atualizado', '>', Timestamp.fromMillis(ultima))) : todas,
  );
  for (const d of dados.docs) {
    const { atualizado, ...m } = d.data();
    if (atualizado) ultima = Math.max(ultima, atualizado.toMillis());
    if (m['apagada']) locais.delete(m['id']);
    else locais.set(m['id'], m as Musica);
  }
  const lista = [...locais.values()];
  localStorage.setItem('musicas', JSON.stringify(lista));
  localStorage.setItem('ultima', String(ultima));
  return lista;
}

export const gravar = (m: Musica) =>
  setDoc(doc(db, 'musicas', String(m.id)), { ...m, atualizado: serverTimestamp(), atualizadoPor: auth.currentUser?.uid ?? '' }, { merge: true });

export const entrar = (email: string, senha: string) => signInWithEmailAndPassword(auth, email, senha);
export const sair = () => signOut(auth);

export const nomeConta = signal('');

export async function criarConta(nome: string, email: string, senha: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email, senha);
  await updateProfile(user, { displayName: nome });
  nomeConta.set(nome);
}
export const recuperarSenha = (email: string) => sendPasswordResetEmail(auth, email);

const meuTom = (id: number) => doc(db, 'usuarios', auth.currentUser!.uid, 'tons', String(id));
export const guardarTom = (id: number, tom: string) => (tom ? setDoc(meuTom(id), { tom }) : deleteDoc(meuTom(id)));

// Uma cópia dos tons fica no aparelho para funcionar sem internet
export function observarConta(avisar: (admin: boolean, logado: boolean, tons: Record<number, string>) => void) {
  onAuthStateChanged(auth, async (u) => {
    if (!u) {
      localStorage.removeItem('tons');
      nomeConta.set('');
      return avisar(false, false, {});
    }
    if (u.displayName) nomeConta.set(u.displayName);
    let tons: Record<number, string> = JSON.parse(localStorage.getItem('tons') ?? '{}');
    avisar(false, true, tons);
    // contas criadas direto no Firebase não têm nome: usa o que está em "admins"
    const admin = await getDoc(doc(db, 'admins', u.uid)).then((d) => {
      if (!u.displayName && d.data()?.['nome']) nomeConta.set(d.data()!['nome']);
      return d.exists();
    }, () => false);
    try {
      const dados = await getDocs(collection(db, 'usuarios', u.uid, 'tons'));
      tons = Object.fromEntries(dados.docs.map((d) => [d.id, d.data()['tom']]));
      localStorage.setItem('tons', JSON.stringify(tons));
    } catch (erro) {
      console.error(erro);
    }
    avisar(admin, true, tons);
  });
}
