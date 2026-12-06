# Relatório atual do projeto — UNIFESPERS ARENA

**Data da análise:** 5 de dezembro de 2026  
**Escopo:** código e arquivos presentes no diretório de trabalho, incluindo alterações locais ainda não commitadas.

## 1. Resumo executivo

UNIFESPERS ARENA é um protótipo de jogo de luta por turnos para dois jogadores locais. O frontend React oferece seleção de equipes, arena visual, ficha de personagens, ações, alvos, vida, efeitos, sequência de turnos e controles de pausa. O backend Express mantém o catálogo e executa as regras da partida.

O catálogo e as partidas agora usam as classes reais de **Théo, Gabriel e Lukinhas**, incluindo suas habilidades, passivas e efeitos. As equipes podem ter de um a quatro integrantes; o elenco atual oferece três escolhas distintas por equipe. A seleção e o combate exibem os ícones que correspondem aos nomes reais dos recursos, e habilidades com alvos aliados, múltiplos ou sem alvo são suportadas.

**Estado técnico:** TypeScript do backend e do app React, além do lint do client, passaram após a integração. O build padrão do client ainda tem a falha preexistente TS18003 em `client/tsconfig.node.json`.

## 2. Arquitetura e tecnologias

O repositório é um monorepo TypeScript:

```text
poogame/
├── server.ts                 # Inicialização do Express
├── src/
│   ├── controllers/          # Regras do jogo, personagens, habilidades, efeitos e API
│   │   ├── characters/       # Classes específicas adicionadas pela backEnd_Theo
│   │   └── effect_list.ts    # Implementações concretas de efeitos
│   ├── models/               # Catálogo e sessão em memória
│   └── routes/               # Rotas Express
└── client/
    ├── src/                  # Aplicação React e estilos
    └── public/               # Cenário, logo, frames e ícones
```

- **Backend:** Node.js, Express 5 e TypeScript.
- **Frontend:** React 19, TypeScript, Vite 8 e CSS.
- **Comunicação:** chamadas `fetch` para `/api`; durante desenvolvimento, o Vite encaminha essas chamadas para `http://localhost:5000`.
- **Persistência:** não existe banco de dados. O catálogo está em código e a partida ativa permanece somente na memória do processo.
- **Organização:** há separação entre rotas, controllers e models, mas não é uma implementação MVC estrita: por exemplo, `CharacterModel` instancia classes de domínio/controladores de combate.

Arquivos principais: [server.ts](./server.ts), [gameRoutes.ts](./src/routes/gameRoutes.ts), [vite.config.ts](./client/vite.config.ts), [App.tsx](./client/src/App.tsx).

## 3. O que a interface oferece

### Seleção de personagens

- Dois painéis independentes, um para cada jogador, com até quatro posições por equipe.
- Cada jogador escolhe de um a quatro personagens do elenco real. Um personagem pode ser escolhido uma vez em cada equipe, mas não repetido dentro da mesma equipe.
- Remover um personagem deixa a posição vazia; a próxima escolha ocupa a primeira vaga livre.
- Os retratos aparecem frente a frente, com a equipe 2 espelhada.
- Hover/foco em um retrato abre uma ficha com atributos, habilidades e passivas cadastradas.
- O botão **FIGHT!** inicia quando cada equipe tiver pelo menos um personagem.

### Arena e visual

- O cenário da seleção e da luta é o mesmo desenho original do campus, em [arena-stage.svg](./client/public/arena-stage.svg).
- A identidade inclui a logo [arena-unifespers-logo.png](./client/public/arena-unifespers-logo.png), cores azul/vermelha para as equipes, favicon e sprites animados.
- A composição foi ajustada para tela cheia e tamanhos menores; a seleção e o combate compartilham a geometria da formação para manter os personagens alinhados.
- Os estilos estão concentrados em [App.css](./client/src/App.css), que acumula várias camadas de regras e ajustes responsivos de alterações sucessivas.

### Combate

- As equipes permanecem na arena. O personagem do turno atual tem as ações habilitadas; alvos permitidos dependem da habilidade (inimigos, aliados ou ambos), suas posições e quantidade.
- Cada personagem mostra barra de vida, valor atual e efeitos ativos somente como ícones em uma lista que quebra para novas linhas (ou “Sem efeitos”).
- Ao perder vida, o retrato pisca em vermelho e treme; ao recuperar vida, recebe um brilho verde e um pulso.
- Se o personagem do turno estiver com **Lascado**, a linha de comando avisa que ele só pode pular o turno; as habilidades ficam bloqueadas.
- Passar o mouse ou focar um personagem na sequência de turnos abre a ficha completa, com atributos atuais, habilidades, passivas, efeitos e ícones; ao sair, ela fecha. A ficha não tem rolagem interna, e o retrato na arena fica reservado para selecionar alvos.
- A ficha de habilidade/efeito aparece ao passar o mouse ou focar o item, inclusive habilidades desabilitadas de personagens fora do turno.
- **PULAR** avança o turno sem ação. **EXECUTAR** envia a habilidade e os alvos; ações sem alvo enviam uma lista vazia e ações de dois alvos permitem selecionar ambos.
- Depois de uma ação bem-sucedida, o backend avança automaticamente para o próximo personagem, exceto quando a partida termina.
- A fila de iniciativa mostra retratos, velocidade, equipe atual e personagens eliminados esmaecidos.
- **PAUSAR** abre um modal com retomar, reiniciar com as mesmas equipes e encerrar a partida.

O estado e os fluxos de tela ficam em [App.tsx](./client/src/App.tsx); o ponto de montagem React é [main.tsx](./client/src/main.tsx), com tema global em [index.css](./client/src/index.css).

## 4. Catálogo atual

O catálogo está em [characterModel.ts](./src/models/characterModel.ts) e instancia as classes concretas da pasta `src/controllers/characters/`:

| Personagem | HP | Ataque | Defesa | Velocidade | Habilidades ativas | Passivas |
|---|---:|---:|---:|---:|---|---|
| Théo | 120 | 7 | 13 | 4 | Théo do Ônibus; Vai ter sessão…; O Theo, Trivago; pode trocar a terceira por Códex de Lux | Indiano Guerreiro; Perdi… |
| Gabriel | 100 | 10 | 10 | 5 | To Vendo Reels; Olha Esse Vídeo; Abra o Roblox | Bicho-Pau; I Love Stacking |
| Lukinhas | 150 | 6 | 25 | 2 | Fêi, cê tem que entender...; Copo d'água GOAT; A mimir *Ronca* | Ham? Burger; Individuo Imovel |

O catálogo expõe descrições e metadados de alvo, não valores genéricos de dano: cada habilidade executa as regras implementadas em sua classe. O Códex de Lux também aparece na ficha de Théo, pois é uma transformação possível de sua passiva. As posições, equipe permitida e quantidade de alvos são validadas no backend e orientam a interface.

## 5. Como a partida funciona no backend

1. `GET /api/personagens` entrega o catálogo usado pela seleção.
2. `POST /api/jogo` valida de um a quatro IDs inteiros e distintos por equipe, confere que existem e cria a partida. A mesma pessoa pode aparecer uma vez em cada equipe.
3. O model instancia os combatentes com IDs de partida **101–104** para o jogador 1 e **201–204** para o jogador 2, conforme a quantidade selecionada. A ordem escolhida define as posições da equipe.
4. O motor cria a ordem de iniciativa por velocidade decrescente. Empates são embaralhados no início da partida; a sequência é mantida nas rodadas seguintes.
5. No início da primeira rodada, os efeitos/passivas recebem os callbacks de início de rodada e cada combatente vivo recebe até duas ações aleatórias válidas para sua posição e quantidade de alvos disponível. Ao concluir seu turno (incluindo **PULAR**), o personagem sorteia suas próprias ações novamente; as opções dos outros personagens permanecem iguais até seus turnos.
6. O jogador usa `POST /api/acao/:id` com o ID da habilidade, o jogador, o ID da instância ativa e os IDs dos alvos. O backend valida turno, habilidade sorteada, existência, vida, quantidade, posições e equipe compatível com a habilidade. A lista de alvos pode ficar vazia para uma ação sem alvo.
7. Uma ação bem-sucedida avança a iniciativa automaticamente. `GET /api/novarodada` é o endpoint usado por **PULAR**; apesar do nome, ele avança o próximo turno e inicia a rodada seguinte quando a fila acaba.
8. A partida termina quando uma das equipes não tem personagens vivos. `POST /api/jogo/encerrar` limpa a sessão ativa.

O snapshot da partida inclui o ator atual, equipes, sequência, atributos, HP, efeitos, ações por personagem e estado de encerramento. A validação e montagem do snapshot estão em [gameController.ts](./src/controllers/gameController.ts); o motor está em [game.ts](./src/controllers/game.ts), e a sessão em memória em [gameModel.ts](./src/models/gameModel.ts).

### Cálculo de dano e extensibilidade

As habilidades especializadas usam `Skill` para validação de posições, acertos, esquiva, dano e callbacks; habilidades de suporte também curam, aplicam efeitos ou agem sem alvo selecionado. O cálculo comum de ataques considera ataque, defesa e bônus de passivas. A classe `character` oferece callbacks para início de turno/rodada, ataque, dano recebido, cura, efeitos e passivas.

O sistema-base de `Passive`/`Effect` está em [passives.ts](./src/controllers/passives.ts); as implementações concretas em [effect_list.ts](./src/controllers/effect_list.ts) e `src/controllers/characters/` estão ligadas às partidas. A classe-base `character.tryDodge()` retorna falso, mas Gabriel sobrescreve esse comportamento com sua passiva.

## 6. API disponível

Todas as rotas abaixo são montadas sob `/api`:

| Método e caminho | Finalidade | Payload/observação |
|---|---|---|
| `GET /api/status` | Verifica se o Express está ativo. | Retorna mensagem de status. |
| `GET /api/personagens` | Retorna o catálogo. | Inclui atributos, caminho de sprites, habilidades e lista de passivas. |
| `POST /api/jogo` | Cria/substitui a partida ativa. | `{ "player1": [1,2], "player2": [3] }` (cada equipe aceita de 1 a 4 IDs) |
| `GET /api/novarodada` | Avança um turno ou inicia a rodada seguinte. | Não recebe body. |
| `POST /api/acao/:id` | Executa uma habilidade do turno. | `{ "playerId": 1, "personagemId": 101, "alvos": [201] }`; habilidades sem alvo usam `"alvos": []`. |
| `POST /api/jogo/encerrar` | Encerra e remove a partida ativa. | Não recebe body. |

Os IDs enviados em `player1` e `player2` são IDs do catálogo; os IDs usados em ações e snapshots são IDs das instâncias criadas para a partida.

Há também `UserModel`, `UserController` e `userRoutes`, mas são exemplos/simulações e **não estão montados no servidor**. Não há autenticação, contas, banco de dados nem múltiplas sessões simultâneas: iniciar outra partida substitui a sessão global ativa.

## 7. Inventário de arquivos e assets

### Backend

- [server.ts](./server.ts): instancia Express, ativa JSON, monta as rotas de jogo, expõe `/api/status` e serve `client/dist` em produção.
- [src/models/characterModel.ts](./src/models/characterModel.ts): catálogo e fábricas dos três personagens reais.
- [src/models/gameModel.ts](./src/models/gameModel.ts): sessão única em memória, com criação, consulta e encerramento.
- [src/controllers/gameController.ts](./src/controllers/gameController.ts): endpoints, validações e snapshots.
- [src/controllers/game.ts](./src/controllers/game.ts): equipes, turnos, iniciativa e ações disponíveis.
- [src/controllers/character.ts](./src/controllers/character.ts): atributos, vida, combate, passivas e efeitos.
- [src/controllers/skill.ts](./src/controllers/skill.ts), [types.ts](./src/controllers/types.ts) e [passives.ts](./src/controllers/passives.ts): comportamento-base de habilidades, regras de alvo, passivas e efeitos.
- `src/controllers/characters/`: classes especializadas `Theo`, `Gabriel` e `Lukinhas`, com habilidades/passivas específicas vindas de `origin/backEnd_Theo`.
- [src/controllers/effect_list.ts](./src/controllers/effect_list.ts): efeitos concretos usados pelas classes especializadas.
- [src/controllers/types.ts](./src/controllers/types.ts): contratos e resultados de combate.
- `src/models/userModel.ts`, `src/controllers/userController.ts` e `src/routes/userRoutes.ts`: exemplo de usuários não integrado.

### Frontend e mídia

- [client/src/App.tsx](./client/src/App.tsx): estado React, integração da API, seleção, ficha, combate e modal de pausa.
- [client/src/App.css](./client/src/App.css): layout e estilos de seleção, arena, batalha e estados responsivos.
- [client/src/index.css](./client/src/index.css): reset e variáveis de tema.
- [client/index.html](./client/index.html): título, idioma e favicon.
- `client/public/personagens-frames/`: inclui cinco frames para cada personagem real; Lukinhas usa `08_lukinhas`.
- `client/public/Icones/Ativas/`: **22 ícones** de habilidades ativas.
- `client/public/Icones/Passivas/`: **14 ícones** de passivas.
- `client/public/Icones/Efeitos/`: **15 ícones** de efeitos.
- `client/public/arena-stage.svg`, `arena-unifespers-logo.png`, `favicon.png` e `favicon.svg`: cenário e identidade visual.
- `client/src/assets/`: assets padrão do template Vite/React ainda presentes.

**Ícones:** são exibidos na ficha, nos botões de habilidade e nos efeitos ativos quando o nome do asset corresponde ao nome real após normalização de acentos e pontuação. Recursos sem correspondência exata continuam sem ícone.

## 8. Como executar

### Desenvolvimento

Instale as dependências na raiz e no client, se necessário:

```powershell
npm install
Set-Location client
npm install
```

Inicie em terminais separados:

```powershell
# Terminal 1, na raiz: backend (porta 5000 por padrão)
npm run dev

# Terminal 2, dentro de client: frontend (porta 3000)
npm run dev
```

O frontend acessa a API por `/api`, e o proxy do Vite direciona as chamadas à porta `5000`. `PORT` pode sobrescrever a porta do backend.

### Produção

Os scripts previstos são `npm run build` na raiz e `npm start`, com `NODE_ENV=production` para servir os arquivos de `client/dist` pelo Express. **No estado inspecionado, o build padrão não conclui** pelos erros da seção seguinte; não trate o bundle Vite isolado como validação completa do TypeScript.

## 9. Verificações e pendências técnicas

Verificações executadas durante esta análise:

- `npm run lint --prefix client`: **passou**.
- `npx vite build` dentro de `client`: **passou** e gerou os arquivos de distribuição.
- `npx tsc --noEmit` na raiz: **passou** após integrar a referência do motor de jogo às classes.
- `npx tsc --project tsconfig.app.json --noEmit` dentro de `client`: **passou** após ajustar parâmetros não utilizados nas classes importadas.
- Testes de API: elenco real, equipes de um integrante, rejeição de equipe vazia, ação sem alvo e habilidade de cura com dois aliados: **passaram**.
- Transformação de Théo: a ação sorteada no slot 3 passa a exibir Códex de Lux quando a passiva substitui a habilidade: **passou**.
- `npm run build --prefix client`: **falhou** com TS18003 para `client/tsconfig.node.json`, cujo `include` aponta para `vite.config.ts`.
- O script `test` da raiz é apenas um placeholder que termina com erro (“no test specified”); não foi encontrada suíte de testes do projeto.
- `git diff --check`: sem erros de whitespace na verificação feita.

Pendências técnicas:

1. Resolver o erro TS18003 do build padrão do client em `client/tsconfig.node.json`.
2. Adicionar uma suíte de testes automatizados para as regras de combate; atualmente o script `test` da raiz é apenas um placeholder.
3. Se o jogo precisar de persistência, contas ou partidas simultâneas, substituir a sessão global em memória por armazenamento e sessões identificadas.

## 10. Estado Git do diretório

As branches remotas foram verificadas: `origin/gabriel` já era ancestral da `main`; `origin/backEnd_Theo` foi integrada pelo merge commit local `ca35b1d`. O commit `13ffc87` registra ajustes pequenos de TypeScript nas classes recebidas. A `main` agora contém a história das branches remotas, está **36 commits à frente de `origin/main`** e ainda não foi enviada por push.

**O conteúdo local anterior ao merge foi preservado**, incluindo alterações em README, servidor, catálogo/controladores de jogo, interface, estilos, logo, favicon, cenário, frames de Arthur e Vinicius e os 51 ícones. Esses arquivos permanecem sem commit/push. Uma cópia de segurança temporária do estado local ainda está no stash do Git.
