import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, getFirestore, query, serverTimestamp, setDoc,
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
  setDoc(doc(db, 'musicas', String(m.id)), { ...m, atualizado: serverTimestamp() }, { merge: true });

export const entrar = (email: string, senha: string) => signInWithEmailAndPassword(auth, email, senha);
export const sair = () => signOut(auth);

export function observarAdmin(avisar: (admin: boolean, logado: boolean) => void) {
  onAuthStateChanged(auth, async (u) => {
    if (!u) return avisar(false, false);
    const admin = await getDoc(doc(db, 'admins', u.uid)).then((d) => d.exists(), () => false);
    avisar(admin, true);
  });
} 
