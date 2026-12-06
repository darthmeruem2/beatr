# Direção visual

Beatr. é uma plataforma de descoberta cultural. A home responde primeiro onde ir e o que ver; a divulgação explica como artistas, locais, produtores e promoters podem apresentar seu trabalho.

## Prioridade das referências

1. Pedido atual: marca Beatr., mesma Circular Std, preservar a estrutura dos perfis e cards; retirar estrelas dos locais e mostrar localização.
2. PNGs originais: fotografias, proporções de cards, perfil de artista com retrato sobreposto, perfil de local centralizado e controles de ingressos em vermelho.
3. DESIGN.md: espaço em branco, escala tipográfica, superfícies planas e ações escuras para home e divulgação. A fonte Airbnb Cereal e a proibição de grids não substituem a fonte e os cards pedidos pelo usuário.
4. Contexto Vesteras: descoberta, social e ingressos como visão de produto; sem expandir esta entrega para pagamentos, gestão ou infraestrutura.

## Plano aplicado

- Branco `#ffffff`, texto `#222222`, apoio `#666666`, faixa `#f7f7f7`, divisória `#e7e7e7`. Vermelho reservado ao ingresso, conforme o original.
- Circular Std 400, 500 e 700; Book Italic apenas em títulos de obras na biografia.
- Home: título e busca, fotografia de festival, atalhos, festivais, artistas, locais, divulgação, shows e agenda.
- Divulgação: título, escolha do público, foto e proposta específica, benefícios, exemplo navegável de perfil e perguntas frequentes.
- Sem sombras de cards, fundos decorativos ou animações contínuas. GSAP faz somente a entrada do título e a transição da fotografia ao mudar o público, respeitando movimento reduzido.
- Layout responsivo com 3 colunas para eventos e locais e 4 para artistas no desktop. No celular, eventos/locais passam a uma coluna; artistas a duas.
- Fotos e cards originais quadrados nos cantos; controles novos com raio 8 px; fotos editoriais até 10 px. Essa distinção preserva os componentes existentes.

## Revisão crítica

A sequência original de chamadas promocionais foi condensada em um único bloco na home e uma página de divulgação com públicos separados. Isso dá prioridade à descoberta sem mudar os cards.

A paleta medida nas páginas inteiras contém cores das fotografias. Não deve ser tratada como uma lista de cores da interface: o marrom/laranja detectado como "accent" pertence às imagens, não a botões novos. A diferença na cobertura global de cores é esperada quando a home é reorganizada. As fotografias preservadas podem ser comparadas separadamente.

A capa do artista fornecida em PNG já contém parte do retrato sobreposta. As proporções dessa sobreposição foram medidas para evitar bordas duplicadas. Um recorte limpo da mesma capa é usado no celular.
