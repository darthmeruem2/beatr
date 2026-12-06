# Beatr.

Marketplace de eventos, artistas e locais, construído a partir do design original. A aplicação principal usa Next.js, React, TypeScript e Supabase. O protótipo Vite foi preservado para comparação.

## Executar

```powershell
npm.cmd install
npm.cmd run dev
```

Abra **http://localhost:3000**. Sem backend configurado, o desenvolvimento apresenta o catálogo demonstrativo. Contas e compras não são simuladas. Para usar dados reais, configure `.env.local` a partir de `.env.example` e defina `NEXT_PUBLIC_DEMO_MODE=false`.

## Rotas principais

- Descoberta: `/`, `/buscar`, `/eventos`, `/artistas`, `/locais`.
- Exemplos visuais: `/artistas/kendrick`, `/locais/tokyo`, `/evento/ultra`.
- Divulgação: `/divulgar/artistas`, `/divulgar/locais`, `/divulgar/eventos`, `/divulgar/promoters`.
- Conta e social: `/cadastro`, `/entrar`, `/conta`, `/agenda`, `/feed`, `/pessoas`.
- Gestão: `/painel`, `/painel/eventos/novo`, `/admin`.
- Bilheteria: `/ingressos`, `/painel/checkin/[id]`.
- Promoters: `/promoter`, `/r/[code]`.

## Verificação

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
# Com a aplicação demonstrativa em localhost:3000:
node scripts/check-app.mjs
```

Os testes PostgreSQL locais usam PGlite com autenticação de teste. Cobrem regras de acesso, gestão, estoque, idempotência, QR, check-in, reembolso, privacidade e importação. Não substituem testes remotos de Auth, Storage, PostGIS ou Stripe. Capturas ficam em `test-results/app`.

## Design

Circular Std local, fotografias extraídas das referências e estrutura original dos cards e perfis. Locais exibem a localização abaixo do nome, sem estrelas. Home e divulgação receberam nova hierarquia e copy. Os arquivos em `design original` não foram modificados.

```powershell
npm.cmd run prototype
# Protótipo anterior: http://127.0.0.1:5173
npm.cmd run test:prototype
```

O armazenamento local do protótipo permanece separado das contas e do banco da aplicação principal.

## Publicação

A aplicação e as migrações estão implementadas localmente. Publicação e testes conectados dependem de acesso às contas Vercel e Supabase. A integração financeira é restrita a testes; operação comercial e repasses não estão liberados.

Detalhes: [Implementação](docs/IMPLEMENTACAO.md), [Deploy e pendências](docs/DEPLOY.md), [Catálogo regional](docs/PLACES.md).