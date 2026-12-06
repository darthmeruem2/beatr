# Contexto complementar: MVP Master v1.1

Documento recebido: `C:/Users/Meruem/Downloads/VESTERAS_MVP_MASTER_v1.1.md`.
Lido em 20/09/2026. É uma especificação de produto fornecida como contexto adicional; sua lista de comandos para o Cursor não autoriza, por si só, implementar todo o MVP nesta etapa.

## Decisões atuais que continuam prevalecendo

- Marca: **Beatr.**, substituindo Vesteras.
- Fonte: **Circular Std**, encontrada nos arquivos do usuário e já aplicada.
- Preservar a estrutura visual dos perfis e dos cards originais.
- Locais sem estrelas; localização abaixo do nome.
- Melhorias desta etapa concentradas em home, divulgação e copy.
- A paleta creme, a alternativa de fonte serifada e a modernização dos cards sugeridas pelo documento não substituem essas decisões explícitas.

## Informações novas ou mais detalhadas

- Quatro pilares: descoberta, social, locais (Places) e ingressos. Promoters são uma camada de distribuição.
- Locais podem existir antes do cadastro de seus administradores. O documento propõe importação regional com Overture Maps, começando por São Paulo e Grande São Paulo.
- Busca geográfica com PostgreSQL/PostGIS; taxonomia própria, deduplicação e registro da origem de cada campo.
- Google Places aparece como enriquecimento sob demanda, não como banco mestre. Dados confirmados pelo proprietário têm prioridade sobre sincronizações externas.
- Reivindicação e verificação de perfis, equipes por local e permissões por função.
- "Vou" e "Tenho interesse" são estados distintos. Atividades geradas por essas ações alimentam o feed e os cards compartilháveis, sem posts manuais.
- Ingressos próprios e externos têm fluxos distintos. Um clique para uma bilheteria externa não equivale a uma venda confirmada.
- Uma conta pode acumular papéis de usuário, organizador, promoter e gestor.
- Comentários, avaliações nativas, reservas de mesa, pedidos, chat e stories ficam fora do MVP descrito.

## Relação com a prévia atual

| Área | Situação atual | Escopo descrito para o produto |
| --- | --- | --- |
| Home e catálogos | Interface com dados demonstrativos | Personalização por cidade, interesses e relações |
| Locais | Perfis e galeria baseados nos PNGs | Base regional, busca por distância, proveniência e reivindicação |
| Social | Favoritos, seguir e interesse salvos no navegador | Contas reais, estados distintos, feed e compartilhamento |
| Pessoas | Sem catálogo ou perfil social completo | Busca de pessoas, perfil, estatísticas e privacidade |
| Ingressos | Seleção demonstrativa; sem pagamento | Estoque, lotes, checkout, ingresso, QR e check-in |
| Divulgação | Copy e rascunhos locais por público | Publicação por organizadores e distribuição por promoters |
| Comentários | Áreas visuais herdadas do design, sem implementação | Fora do MVP; rever sua presença ao fechar as telas de produto |
| Arquitetura | React/Vite para revisão da interface | Documento sugere Next.js/TypeScript e backend modular com PostGIS |

Nenhum serviço externo, importador, banco, pagamento ou mudança de stack foi iniciado apenas pelo recebimento deste documento.

## Ordem de implementação proposta pelo documento

Fundação e permissões; locais/artistas; eventos/descoberta; social; ingressos/check-in; promoters; enriquecimento de locais.

Esse sequenciamento é contexto para a próxima etapa de implementação do produto, não uma redefinição automática da entrega visual atual.
