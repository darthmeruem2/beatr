# Catálogo regional de locais

Fonte preparada: Overture Places, extração GeoJSONL restrita a São Paulo e região metropolitana. O importador lê `basic_category`, `taxonomy.primary` e o campo legado `categories.primary`, aceita lugares abertos com confiança >= 0,8 e registra as fontes de cada registro.

1. Obter uma extração regional pela documentação oficial do Overture.
2. Rodar `node scripts/import-places.mjs arquivo.geojsonl` para conferir os totais, sem alterar o banco.
3. Com um projeto Supabase configurado e migrado: `node --env-file=.env.local scripts/import-places.mjs arquivo.geojsonl --apply`.

Perfis reivindicados e campos confirmados pelo responsável são preservados. Nomes equivalentes a menos de aproximadamente 100 m entram em uma fila de possíveis duplicados, sem fusão automática. A resolução dessa fila ainda depende de análise administrativa. O script não baixa uma base mundial nem faz consultas ao Google Places.

Antes de importar um lote real, arquivar o identificador da versão, licenças e atribuições aplicáveis. Nenhum lote real foi importado durante o desenvolvimento local.

Referências consultadas em 20/09/2026:
- [Overture Places](https://docs.overturemaps.org/guides/places/)
- [Schema Place](https://docs.overturemaps.org/schema/reference/places/place/)

PostGIS e Storage requerem validação no Supabase. Os testes locais PostgreSQL cobrem as regras de importação, mas não a extensão geográfica ou as políticas reais do serviço Storage.
