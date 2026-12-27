# Repertório Betel

Letras e cifras da Igreja Batista Betel Augusto Franco. PWA instalável em Android, iPhone e computador, com uso offline.

Endereço: https://ibbaf-letras.web.app

## O que faz

- Lista e pesquisa por nome ou trecho da letra
- Letra e cifra, com troca de tom e PDF
- Conta opcional para guardar o tom de cada cantor
- Admins criam, editam e apagam músicas

## Tecnologia

Angular (PWA), Firebase (Authentication, Firestore e Hosting, no plano gratuito Spark) e jsPDF.

## Pastas

| Caminho | Conteúdo |
|---|---|
| `app-mobile/src/app/app.ts` | Navegação, lista e leitura |
| `app-mobile/src/app/paginas` | Edição e perfil |
| `app-mobile/src/app/componentes` | Cifra, PDF e avisos |
| `app-mobile/src/app/servicos` | Firebase, acordes, pesquisa e PDF |
| `scripts` | Semente e importação de cifras |
| `publicar.ps1` | Publicação em um comando |

## Preparar um computador novo

1. Instale o Node.js LTS (20.19 ou mais novo) e o Git.
2. Clone o repositório e rode `npm install` em `app-mobile` e em `scripts`.
3. Confira `app-mobile/src/app/servicos/firebase-config.ts` (Firebase > Configurações do projeto > Seus apps).
4. Peça acesso ao projeto `ibbaf-letras` no Firebase e rode `npx firebase-tools login`.

## Desenvolver

```powershell
cd app-mobile
npm start   # http://localhost:4200
```

O modo de desenvolvimento usa o **mesmo banco do app publicado**. Apague o que criar para testar.

## Publicar

```powershell
powershell -ExecutionPolicy Bypass -File .\publicar.ps1
```

O script baixa o repertório para dentro do app (`public/musicas.json`), compila e envia. Quem já instalou recebe a versão nova ao abrir o app de novo.

Alterações em músicas **não precisam de publicação**: chegam aos aparelhos quando abrirem com internet.

## Dados

- `musicas/{id}`: `nome`, `letra`, `tom`, `cifra`, `apagada`, `atualizado`, `atualizadoPor`
- `usuarios/{uid}/tons/{idDaMusica}`: `tom`
- `admins/{uid}`: `nome`

Sempre altere músicas **pelo app**. Edições feitas no painel do Firebase não atualizam `atualizado` e não chegam a quem já baixou. Apagar pelo app só marca `apagada: true`, então dá para recuperar.

## Regras do Firestore

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /musicas/{id} {
      allow read: if true;
      allow write: if request.auth != null
        && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    match /usuarios/{uid}/tons/{id} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    match /admins/{uid} {
      allow get: if request.auth != null && request.auth.uid == uid;
      allow write: if false;
    }
  }
}
```

## Novo admin

A pessoa cria a conta no app. No Firebase, copie o UID em Authentication > Usuários e crie `admins/{UID}` com o campo `nome`.

## Cifras

Cole a folha no campo Cifra, com os acordes em cima da letra. Se algo não for reconhecido, use colchetes: `[G]`, `Pri[G]meira` ou `[Sobe o tom]`.

## Cuidados

- Não cadastre cartão nem mude para o plano Blaze: no Spark não há cobrança.
- A senha da conta da igreja fica com poucas pessoas, com verificação em duas etapas.
