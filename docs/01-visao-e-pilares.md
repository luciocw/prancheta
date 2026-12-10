# 01 · Visão e pilares

## O que é

**Prancheta** é um jogo de gestão esportiva no espírito do Elifoot 98: você é o técnico, escala o time, mexe no caixa e assiste à rodada inteira acontecer ao mesmo tempo, placar por placar. Simples de aprender, difícil de largar.

Tem dois modos que compartilham o mesmo motor de ligas, finanças e carreira:

- **Prancheta Futebol**: Brasil (4 divisões), Inglaterra, Espanha, Itália, Alemanha, Portugal, Argentina, Uruguai, Chile e Colômbia, com copas nacionais e continentais.
- **Prancheta Gridiron** (futebol americano): seis ligas inspiradas em NFL, UFL, LFA (México), GFL (Alemanha), AFL (Áustria) e Superliga D1 (Brasil).

## Decisões já tomadas pelo dono do projeto

| Tema | Decisão |
|---|---|
| Ordem | Futebol primeiro; futebol americano depois, sobre o mesmo motor |
| Destino | Publicar no futuro, então times, jogadores e competições são **fictícios**, com editor para o jogador renomear |
| Fidelidade | Jogabilidade fiel ao Elifoot 98, identidade visual própria |
| Ligas de futebol na v1 | Brasil A–D, Europa principal, América do Sul e copas |
| Plataforma | Web/PWA, jogável no celular e no desktop, publicado no GitHub Pages |
| Nome | Prancheta (repositório `luciocw/prancheta`) |
| Modos do futebol | **Mundo** (cada país com a sua liga) e **Clássico** (pirâmide única com 4 ou 8 divisões de 20 times e uma Grande Copa) |
| Dificuldade | Não existem modos fácil, normal ou difícil. O peso das decisões vem da tática (encaixe entre posturas e estilo visível do adversário) |
| Países de elite | Brasil, Inglaterra, Espanha, Itália e Alemanha têm o mesmo nível; nenhum país é maior |
| Rendimento e carreira | O rendimento do time depende da reputação do técnico; a vantagem total do técnico tem limite de ±12% |
| Liga Nacional (gridiron) | Segue o formato atual da NFL, sem simplificação. Inegociável |
| Demais ligas do gridiron | Liberdade criativa: a Superliga Brasil tem três divisões e 56 times, e a carreira clássica começa na D3 |

## Pilares de design

Toda decisão de produto se mede contra estes cinco pontos. Se uma funcionalidade briga com um deles, ela não entra.

1. **Uma rodada em menos de dois minutos.** Entre abrir o jogo e ver o apito final, o jogador faz no máximo três toques obrigatórios: conferir a escalação, tocar em "Jogar" e passar o intervalo.
2. **A rodada é o espetáculo.** Todos os jogos da divisão rolam juntos na tela, com o relógio correndo e os gols pipocando. É aqui que mora a emoção, e é a tela mais bem cuidada do jogo.
3. **Poucos números, todos legíveis.** Um jogador tem uma Força e uma posição. Não existem 30 atributos escondidos. O que decide o jogo aparece na tela.
4. **Do fundo ao topo.** A carreira começa num time pequeno da última divisão. Subir, ser demitido, receber convite de time maior: essa é a história que o jogo conta.
5. **Sorte na medida.** O melhor time ganha na maioria das vezes, mas zebra existe. Cerca de 70% do resultado vem de força, moral, mando e tática; 30% é acaso (mesma proporção observada no motor original).

## O que fica de fora (de propósito)

- Partida em 2D/3D, treinos detalhados, instruções individuais, coletivas de imprensa.
- Compras dentro do jogo, anúncios, conta online obrigatória.
- Nomes, escudos e uniformes reais de clubes, ligas e atletas.
- Multiplayer online. O que existe é o clássico **vários técnicos no mesmo aparelho**, cada um com seu time.

## Público

Quem jogou Elifoot nos anos 90 e 2000 e quer a mesma sensação no celular, e quem acompanha futebol americano no Brasil e nunca teve um manager simples do esporte, com ligas além da NFL.

## Idiomas

Português do Brasil no lançamento. Todo texto de interface passa por chaves de tradução desde o primeiro dia, para o inglês e o espanhol entrarem depois sem retrabalho.
