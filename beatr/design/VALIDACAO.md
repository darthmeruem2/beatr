# Validação

- Build de produção concluído.
- Testes de navegador: navegação, favoritos persistentes, seguir perfis, busca, filtros e estado vazio, galeria, quantidade e total demonstrativo, Escape em diálogos, rascunhos, abas de divulgação, menu mobile e movimento reduzido.
- Sem overflow horizontal nos sete tipos de página testados em 375, 768 e 1024 px.
- Revisão visual em desktop e celular; fontes completas Circular Std carregadas localmente.
- Perfil do artista: verificação global de paleta aprovada (ΔE médio 1,22; drift de cobertura 0,068).
- Home: comparação global com a imagem antiga não aprovada pelo limite de ΔE máximo (30,96), apesar do ΔE médio 4,62 e drift 0,2353. A fotografia de festival ganhou destaque em relação à antiga foto de cidade. Isso é uma mudança deliberada de composição dentro do redesenho pedido, não recoloração de imagens. O relatório bruto foi preservado.
- Fotografia do hero comparada ao mesmo enquadramento da referência: aprovada (ΔE médio 0,57; máximo 2,28; drift 0,021). Comparar com a foto inteira, antes do recorte, não passou por diferenças de cobertura; ambos os relatórios foram preservados. O enquadramento de referência usa as dimensões renderizadas e `object-position: center 58%`, sem correção de cor.
- Checagem final dos detalhes: Circular Std completa, seis controles sociais no artista e cinco no local, ausência de estrelas no local, painel original de ingresso e links de programação com nomes consistentes.
- As capturas ficam em `test-results`. Os arquivos originais em `design original` foram mantidos intactos.

Limites: catálogo demonstrativo; rascunhos e ações sociais locais. Não foram integrados serviços de contas, publicação, comunidade ou pagamento. Mapas são links para a localização, sem inventar coordenadas nem reutilizar o mapa de outra cidade que aparecia na referência.
