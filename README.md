# MemoCards SM-2

Aplicativo local de flashcards em PT-BR com repetição espaçada pelo algoritmo SM-2. Todos os dados ficam no `localStorage` do navegador, sem necessidade de conta ou servidor.

## Como o SM-2 funciona

A cada cartão revisado, você escolhe uma nota de 1 a 4:

- `1 - Errei`: zera a sequência de acertos, reduz o fator de facilidade (com piso em `1.3`) e agenda o cartão para 1 dia.
- `2 - Difícil`: mantém a progressão com ajuste menor de intervalo e leve redução do fator de facilidade.
- `3 - Bom`: avança o intervalo padrão (`1 dia`, depois `6 dias`, depois `intervalo * EF`).
- `4 - Fácil`: aumenta o fator de facilidade e antecipa um salto maior de intervalo (`4 dias` no primeiro acerto).

## Atalhos no modo revisão

- `Espaço`: virar o cartão para revelar a resposta.
- `1`, `2`, `3`, `4`: registrar a avaliação depois de virar o cartão.

## Formato CSV

Na exportação e importação CSV, as colunas seguem a ordem:

```text
baralho,frente,verso,dica,tags,repeticoes,intervalo,ef
```

- `tags`: separadas por ponto e vírgula (`;`).
- Células que começam com `=`, `+`, `-` ou `@` são neutralizadas com prefixo `'` na exportação.
- O limite de importação é 2 MB.

## Publicação na Vercel

O projeto já inclui `vercel.json` com headers de segurança (`Content-Security-Policy`, `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP` e `CORP`). Basta importar o diretório na Vercel como site estático ou publicar no GitHub Pages diretamente da raiz.

## Verificação

```bash
python3 tests/verify.py
```
