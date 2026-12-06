# Publicação da Beatr.

O usuário autorizou criar e publicar os projetos em suas contas. Em 21/09/2026, Vercel e Supabase ainda não estavam conectados. Nenhum projeto remoto foi provisionado por esta implementação.

## Provisionamento

1. Criar um projeto Supabase dedicado. Guardar configurações em `.env.local`, conforme `.env.example`, sem versionar segredos.
2. Revisar o plano com `node --env-file=.env.local scripts/migrate.mjs`. Aplicar no projeto novo com `--apply`. O script usa transação e checksums e recusa uma instalação desconhecida com `public.profiles` existente.
3. Configurar Auth: confirmação de e-mail, senha mínima de 12 caracteres, TOTP, SMTP, URL pública e redirecionamentos `/auth/callback`.
4. Criar o projeto Vercel como Next.js, build `npm run build`, sem definir `dist` como saída. Configurar as variáveis de ambiente; `NEXT_PUBLIC_APP_URL` deve coincidir com a origem pública usada no navegador.
5. Definir `NEXT_PUBLIC_DEMO_MODE=false`. O catálogo novo aparecerá vazio até o cadastro/importação. Não publicar os eventos demonstrativos como eventos reais.
6. Cadastrar a conta do responsável, confirmar o e-mail e ativar MFA. Atribuir o administrador no banco: `insert into private.app_roles(user_id,role) values ('UUID_DA_CONTA','admin');`.
7. Executar `node --env-file=.env.local scripts/preflight.mjs`.

## Pagamentos

O adaptador usa Stripe Checkout **somente em modo de teste**. Não há cobrança real, Stripe Connect ou repasse automático implementado. Preço e estoque são determinados no banco; a página de sucesso não aprova o pedido.

Cadastrar `/api/webhooks/stripe` para `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded` e `charge.refunded`. Habilitar `CHECKOUT_ENABLED=true` apenas com chave `sk_test_` e webhook configurado.

Reservas retêm estoque até confirmação da expiração pelo provedor. Falhas entre reserva e criação da sessão precisam de reconciliação; não liberar estoque apenas pelo relógio. A automação desse processo precisa ser concluída antes da bilheteria real.

## Testes conectados pendentes

- Migrar no Supabase real e validar PostGIS e Storage.
- Testar cadastro, e-mail, recuperação, sessão e MFA com contas distintas.
- Reivindicar e aprovar por outra conta, conferir equipe e comprovantes privados.
- Comprar em teste, repetir webhook, conferir estoque e QR, repetir check-in e reembolsar.
- Conferir relatórios, feed privado, tentativa de acesso a dados alheios e importação pequena.

## Pendências para operação comercial completa

Conectar as contas; definir PSP e repasses; concluir reconciliação, exclusão/retenção e resolução de disputas/duplicados; definir operador, atendimento e termos comerciais. A existência das telas e dos testes locais não conclui essas etapas.
