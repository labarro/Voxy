<div align="center">

<img src="build/icon.svg" width="88" height="88" alt="Logo do Voxy" />

# Voxy

### Converse. Mostre. Fique por perto.

## Novidades na versão 1.8.0 publicada — Acabamento

Código e última publicação confirmada: **1.8.0**. O [workflow de release](https://github.com/labarro/Voxy/actions/runs/51511023989) concluiu testes, geração, assinatura do catálogo, teste do executável empacotado e publicação; os cinco arquivos públicos, hashes, assinatura Ed25519, notas e endpoint de atualização foram conferidos. [Baixar a 1.8.0](https://github.com/labarro/Voxy/releases/tag/v1.8.0) · [Evidência da publicação](evidence/publication-1.8.0.json). Saída do build: `release/1.8.0/`.

A 1.8.0 refina a experiência 3D da 1.7.0 sem mudar regras de jogos, voz, rede ou hospedagem.

- **Personagens:** mãos orientadas que seguram cartas, peças, taco e bebidas; pés apoiados; transições suaves; olhar limitado para quem fala ou para a tela compartilhada. Ao sentar, os joelhos passam da borda do assento em qualquer altura.
- **Criador:** palco maior com luz de estúdio e sombras, vistas Corpo/Busto/Rosto/Pés, sete poses e miniaturas do seu próprio personagem em cada opção. Aparências salvas continuam válidas.
- **Xadrez, truco e sinuca:** mesas, posturas, câmera e placares refeitos. Regras, física e sincronização continuam as mesmas.
- **Bebidas:** lata, garrafa e caneca redesenhadas, sem marcas comerciais, encostando na boca ao beber.
- **Ambientes:** fogo animado e céu corrigido no Rooftop, paredes iluminadas e feixe suave no Cinema, teto visível no Lounge, tapetes redesenhados.
- **Interface:** aviso de amizade com o nome de quem enviou e o botão **Ver amigos**; textos que quebravam no painel de perfil e no volume individual.

**Compatibilidade:** o host 1.8.0 aceita clientes 1.7.0. Atualize todos para que as mesas e as posições fiquem iguais para cada pessoa. **Problemas conhecidos:** sem aceleração gráfica o 3D continua pesado (use a qualidade Baixo); a barra do sobretudo ainda é rígida em alguns passos. Detalhes: [Salas 3D](SALAS-3D.md) · [Jogos sociais](JOGOS-SOCIAIS.md) · [Validação da 1.8.0](TESTING.md#voxy-180--acabamento) · [Capturas antes e depois](evidence/3d-1.8). Testes feitos na mesma máquina com mídia sintética; não substituem homologação entre computadores diferentes.

## Novidades na versão 1.7.0 publicada — Social Polish

Histórico publicado: **1.7.0**. O [workflow de release](https://github.com/labarro/Voxy/actions/runs/45282534302) concluiu testes, geração, assinatura do catálogo, teste do executável empacotado e publicação; os cinco arquivos públicos, hashes, assinatura Ed25519, notas e endpoint de atualização foram conferidos. [Baixar a 1.7.0](https://github.com/labarro/Voxy/releases/tag/v1.7.0) · [Evidência da publicação](evidence/publication-1.7.0.json). Saída do build: `release/1.7.0/`.

A 1.7.0 corrige o lobby de transmissões, reformula a aba Amigos, adiciona GIF animado ao perfil e alinha a barra lateral, sobre a 1.6.0 Electron. Voz, PTT, webcam, sinalização, hospedagem, DMs, salas 3D e minijogos continuam os mesmos.

- **Transmissões sob escolha:** quando alguém começa a compartilhar, o cartão dessa pessoa ganha o selo **Ao vivo** e o botão **Assistir** — nada abre sozinho, e o vídeo e o áudio da tela só são assinados e reproduzidos depois do clique. **Parar** (no cartão ou no **×** do player) fecha somente a visualização; você continua na chamada. Com duas ou mais transmissões, um seletor acima da grade permite escolher quais assistir (lado a lado). Quem compartilha continua vendo a própria prévia. Ao encerrar, selo, botão, seletor e player somem.
- **Cartão do participante:** selos no topo, avatar ao centro e nome com o botão na base, em faixas separadas — sem sobreposição em cartões grandes ou na faixa compacta sob o vídeo, que agora rola na horizontal.
- **Amigos:** abas **Todos**, **Online**, **Pendentes** e **Adicionar amigo**; busca; uma entrada por pessoa mesmo com amizade em vários servidores; online primeiro, com atividade (em voz, transmitindo); **Mensagem** e **Chamada privada** como ações rápidas e menu com **Ver perfil**, **Copiar ID** e **Remover amizade**. Presença, pedidos e chamadas continuam dependendo do host conectado: quem não está nele aparece com presença não confirmada (nunca "Offline"), e o botão de chamada só existe quando a pessoa está presente.
- **Perfis animados:** foto e capa aceitam PNG, JPEG, WebP e GIF (animado ou estático), com prévia animada antes de salvar. GIFs maiores são recortados e reduzidos continuando animados (avatar até 384 KB/256 px; capa até 1 MB/960 × 360). O GIF é validado pela estrutura real (quadros e pixels decodificados limitados), chega aos outros sob demanda e fica em cache; a sala só transporta a foto estática pequena. Animações pausam fora da tela e com a janela oculta, ficam limitadas a 12 simultâneas e mostram a imagem estática com **movimento reduzido** do Windows ou no **modo de baixo consumo**.
- **Barra lateral:** um único componente para Home, mensagens, amigos, notificações, criar servidor, entrar em sala e novidades; todos 44 × 44 no mesmo eixo dos servidores, inclusive quando a lista de servidores rola.

**Host e participantes devem atualizar para a 1.7.0** para ver GIFs de outros participantes. Um host 1.6.0 aceita clientes 1.7.0, mas ignora o GIF (mostra a foto estática) e não exibe capas GIF. Detalhes: [Personalização e amigos](SOCIAL-E-PERSONALIZACAO.md#amigos-e-chamadas-privadas) · [Validação da 1.7.0](TESTING.md#voxy-170--social-polish). Testes feitos com três instâncias na mesma máquina, captura de tela e GIFs sintéticos; não substituem homologação entre computadores diferentes.

## Novidades na versão 1.6.0 publicada — 3D Overhaul

Histórico publicado: **1.6.0**. O [workflow de release](https://github.com/labarro/Voxy/actions/runs/44973928357) concluiu testes, geração, assinatura do catálogo, teste do executável empacotado e publicação; os cinco arquivos públicos, hashes, assinatura Ed25519, notas e endpoint de atualização foram conferidos. [Baixar a 1.6.0](https://github.com/labarro/Voxy/releases/tag/v1.6.0) · [Evidência da publicação](evidence/publication-1.6.0.json). Saída do build: `release/1.6.0/`.

A 1.6.0 reformula toda a experiência 3D sobre o Voxy Electron 1.5.0, sem retomar a migração nativa. Voz, PTT, Mute, Deafen, compartilhamento, webcam, sinalização, hospedagem e atualizador continuam os mesmos.

- **Personagens novos:** corpos estilizados (base masculina ou feminina) com esqueleto e animações reais (parado, caminhar, correr com **Shift**, sentar, falar, dançar, comemorar). Roupas contínuas que deformam com o corpo, 12 cabelos (curto a afro, rabo, tranças, coque, moicano), barba/bigode, óculos, fones, chapéus, colar, pulseira e mochila. Rosto com piscadas e boca que acompanha a fala real. Aparências salvas continuam válidas.
- **Ambientes reconstruídos:** Lounge (parede da TV em madeira, sofá modular, cantinho de leitura, área de jogos, janelas com vista noturna), Cinema (palco, cortinas, poltronas reclináveis, céu estrelado) e Rooftop ao entardecer (deck, pergolados, varal de luzes, lareira, skyline), com iluminação, reflexos e materiais novos.
- **Sinuca:** mesa, bolas numeradas e tacos redesenhados; **Bola 8** baseada nas regras WPA (lisas e listradas, mesa aberta, faltas, bola na mão, chamada da caçapa da 8, revanche alternando a quebra) além da **Rotação 7**; HUD com grupos, bolas restantes e faltas, também para espectadores; efeito opcional na branca.
- **Bar:** no Lounge e no Rooftop, **E** no balcão para pegar lata, garrafa ou caneca; caminhe e sente com a bebida, **Q** para beber, **Brindar** (com tilintar quando duas pessoas brindam juntas) e **Guardar**. Visível para todos; puramente cosmético.
- **Mesas de Truco e xadrez** com cadeiras; placas de nome compactas e selo de voz ao lado do nome.

**Host e participantes precisam atualizar para a 1.6.0** (layout, bebidas e Bola 8 são validados no host). Modelos de personagem: Quaternius, CC0 ([créditos](THIRD-PARTY-NOTICES.md)). Detalhes: [Salas 3D](SALAS-3D.md) · [Jogos sociais](JOGOS-SOCIAIS.md) · [Assets](ASSETS-3D.md) · [Validação da 1.6.0](TESTING.md#voxy-160--3d-overhaul). As capturas e medições usam GPU por software/aceleração local e clientes na mesma máquina; não substituem homologação com computadores e GPUs diferentes.

## Novidades na versão 1.5.0 publicada — Visual Update

Histórico publicado: **1.5.0**. O [workflow de release](https://github.com/labarro/Voxy/actions/runs/44797207304) concluiu testes, geração, assinatura do catálogo, teste do executável empacotado e publicação; os cinco arquivos públicos, hashes, assinatura Ed25519, notas e endpoint de atualização foram conferidos. [Evidência da publicação](evidence/publication-1.5.0.json). Saída do build: `release/1.5.0/`.

A 1.5.0 traz para o Voxy Electron a identidade visual desenvolvida nas betas nativas do Voxy 2.0, mantendo a arquitetura, os serviços e as funcionalidades da 1.4.1. A migração nativa em Rust foi **congelada, não descartada**: continua preservada na branch `migration/2.0-native-audit`, com suas tags e betas.

- **Visual "Nocturne glass":** superfícies escuras em camadas com brilho sutil, cores de comunicação fixas (fala em verde, mudo e desconectar em vermelho, ao vivo em vermelho vivo) e um design system centralizado em `src/renderer/styles/`.
- **Home:** saudação, chamada em andamento com microfone/ensurdecer, chamadas acontecendo agora, servidores conectados e salvos (com disponibilidade e reconexão) e mensagens recentes — só com dados que o aplicativo já tem.
- **Navegação:** trilho com ícones circulares e pílula de seleção, lateral com status do servidor, cartão de voz com latência e painel de perfil.
- **Chamada:** grade adaptativa 16:9, anel verde de quem fala, prévia da sua câmera/tela no lobby, galeria em destaque com faixa de participantes e dock flutuante.
- **Compartilhar tela:** abas Aplicativos e Telas com miniaturas reais, nome do aplicativo e da janela, resolução do monitor, qualidade e áudio.
- **Chat e DMs:** mensagens agrupadas, ações flutuantes sem deslocar o layout, painel de participantes à direita.
- **Perfis, configurações e administração:** mini perfil com capa e volume individual; hubs com a organização visual da versão nativa. Todos os controles da 1.4.1 foram mantidos.
- **Temas:** Voxy, Oceano, Bosque e Kuromi com as paletas do 2.0; Kuromi mantém suas ilustrações.
- **Salas 3D e minijogos:** cenários, física e regras inalterados; HUD, menus e placares adotam os novos tokens.

Voz, PTT, Mute, Deafen, compartilhamento, webcam, conectividade via Radmin VPN, hospedagem, atualizador e instalador continuam os da 1.4.1. Esta versão **não** altera a conectividade nem remove a necessidade do Radmin VPN. [Design system](DESIGN-SYSTEM.md) · [Validação da 1.5.0](TESTING.md#voxy-150--visual-update).

## Novidades na versão 1.4.1 publicada

**Histórico publicado: 1.4.1.** O [workflow de release](https://github.com/labarro/Voxy/actions/runs/43613943906) concluiu testes, geração, assinatura do catálogo, teste do executável empacotado e publicação. Os cinco arquivos públicos, hashes, assinatura Ed25519, notas e endpoint de atualização foram conferidos. [Evidência da publicação](evidence/publication-1.4.1.json). Saída do build: `release/1.4.1/`.

Esta revisão corrige a entrada na voz com indicação da etapa, timeout do microfone (12 s), inicialização/saída de áudio (5 s), confirmação do servidor e negociação de pares (20 s). Falhas oferecem **Tentar novamente** e **Ver diagnóstico**; **Copiar diagnóstico seguro** exporta etapas e estados sem nomes, IPs, convites, SDP ou credenciais. Uma entrada salva que desapareceu usa o microfone padrão. A sinalização ICE tem orçamento próprio para rajadas de várias interfaces. A causa do relato nos computadores afetados ainda requer validação com seus diagnósticos; acesso ao servidor não comprova conectividade UDP entre pares.

Na sinuca, clique ou arraste no feltro e solte para fixar a direção; mova até a força ou o botão sem alterar a mira. No canvas, **Espaço/Enter** executa e **Esc** desfaz a última seleção. Física, animação e turnos continuam no host.

O host deixa de atualizar jogos sem partidas; medidores param de publicar níveis com as configurações fechadas e suspendem timers visuais em segundo plano. O 3D continua sob demanda, pausa quando oculto e libera recursos ao sair. Em **Configurações → Windows**, o **Modo de baixo consumo de recursos** reduz efeitos, medidores e qualidade 3D adicionalmente. Voz, PTT, reconexão, notificações e PiP preservam seus caminhos existentes.

[Investigação, medições e pendências da 1.4.1](STABILITY-1.4.1.md). Testes com dispositivos sintéticos não substituem validação com microfones físicos e dois computadores pela VPN.

Voz, chat e compartilhamento de tela para o seu grupo de amigos.<br />
Um aplicativo desktop para Windows, com mídia P2P e sala hospedada no seu computador.

![Versão 1.8.0](https://img.shields.io/badge/vers%C3%A3o-1.8.0-9b8cff?style=flat-square)
![Windows 10 e 11 x64](https://img.shields.io/badge/Windows-10%20%2F%2011%20x64-4389e8?style=flat-square)
![WebRTC P2P](https://img.shields.io/badge/WebRTC-P2P-68d6b1?style=flat-square)
![Até 10 participantes](https://img.shields.io/badge/at%C3%A9-10%20participantes-c9233c?style=flat-square)

[⬇ Baixar Voxy 1.8.0](https://github.com/labarro/Voxy/releases/download/v1.8.0/Voxy-Setup-1.8.0-x64.exe) · [Instalar e conectar](INSTALACAO-E-CONEXAO.md) · [Atualizar o Voxy](GUIA-DE-ATUALIZACAO.md) · [Desenvolvimento](#desenvolvimento) · [Documentação](#documentação)

</div>

---

## Novidades na versão 1.4.0 publicada

**Histórico publicado: 1.4.0.** A [release 1.4.0](https://github.com/labarro/Voxy/releases/tag/v1.4.0) foi publicada pelo [workflow](https://github.com/labarro/Voxy/actions/runs/43536372778), incluindo teste do executável empacotado. Os cinco arquivos, assinatura Ed25519, hashes, manifesto, notas e endpoint de auto update foram conferidos. [Evidência da publicação](evidence/publication-1.4.0.json).

A 1.4.0 integra sinuca, Truco Paulista 2×2 e xadrez às salas 3D. As partidas acontecem nas mesas do cenário, com câmeras próprias, objetos físicos, animações dos avatares e controles discretos. O host valida regras, turnos, física e informações privadas.

O menu radial reúne dez emotes, cigarro virtual e cancelamento. O novo Rooftop noturno combina cidade estilizada, pergolados, áreas de conversa, TV e jogos. A voz usa os mesmos serviços, preservando PTT, Mute, Deafen, webcam e compartilhamento.

[Regras e controles dos jogos](JOGOS-SOCIAIS.md) · [Salas 3D](SALAS-3D.md) · [Validação e limites](TESTING.md) · [Licenças](THIRD-PARTY-NOTICES.md). Saída: `release/1.4.0/`. Partidas ficam na memória do host; a sinuca termina por desconexão, enquanto Truco e xadrez reservam o assento por 60 segundos. Atualize todos os participantes para 1.4.0.

## Novidades na versão 1.3.0 publicada

**Histórico publicado: 1.3.0.** A [release 1.3.0](https://github.com/labarro/Voxy/releases/tag/v1.3.0) foi publicada pelo [workflow](https://github.com/labarro/Voxy/actions/runs/43512912215). Os cinco arquivos foram baixados; assinatura Ed25519, SHA-512, SHA-256, notas e endpoint público foram conferidos. [Evidência](evidence/publication-1.3.0.json).

Launcher, navegação e chat foram redesenhados em uma identidade de ardósia e azul mineral. Entrar e hospedar têm caminhos distintos; servidores recentes, filtro de canais e destinos identificados ajudam a retomar uma conversa.

As configurações usam um hub com navegação pesquisável, doze seções e rodapé fixo. Alterações ficam em rascunho até salvar, com opção de desfazer. Administração separa Geral, Imagem, Cargos, Canais de texto, Salas de voz, Ambientes 3D e Convites. Permissões existentes continuam sendo aplicadas pelo host; cargos são identificadores, sem novas permissões.

Temas e cores pessoais continuam disponíveis. Voz, mídia, salas 3D, atualização e integração Windows preservam os serviços existentes. [Design e organização](DESIGN-SYSTEM.md) · [Validação e limites](TESTING.md). Saída: `release/1.3.0/`.

Voxy, Oceano, Bosque e Kuromi foram adaptados ao novo sistema. O Kuromi ganha rosa luminoso, contraste em grafite ameixa, ilustrações da Sanrio armazenadas localmente e efeitos breves de hover, com movimento reduzido respeitado. A prévia do tema fica no hub até salvar. [Fontes e créditos das imagens](src/renderer/public/assets/themes/kuromi/CREDITS.md).

## Novidades na versão 1.2.1 publicada

**Histórico publicado: 1.2.1.** A [release 1.2.1](https://github.com/labarro/Voxy/releases/tag/v1.2.1) foi publicada pelo [workflow](https://github.com/labarro/Voxy/actions/runs/43330910485). Os cinco arquivos foram baixados; assinatura Ed25519, SHA-512, SHA-256, notas e endpoint público foram conferidos. [Evidência](evidence/publication-1.2.1.json).

A base visual do avatar foi reconstruída: torso com perfis suaves, braços/pernas em malhas contínuas deformadas por ossos, mãos e calçados modelados, cabelos com coberturas e mechas curvas e rosto aderente à cabeça. Aparências e estilos salvos continuam compatíveis.

A câmera sentada usa um pivô acima do encosto, resolução de colisão com volume, busca de órbitas livres e proteção explícita contra entrar no avatar. Lounge e Cinema têm teto e quatro paredes completos; a exploração permanece no interior. Forro, luminárias, portas e composição traseira organizam os ambientes. Os tacos foram remontados em pivôs únicos, com corpo e ponta unidos e suporte próprio.

Sinuca, TV, fullscreen, modo assistir, voz e modo tradicional preservam os serviços existentes. [Guia 3D](SALAS-3D.md) · [Modelagem](ASSETS-3D.md) · [Validação e limites](TESTING.md). Saída: `release/1.2.1/`.

A comparação na GPU dedicada manteve FPS equivalentes à 1.2.0. Renderização por software ficou mais lenta com os modelos detalhados; Médio/Alto requerem aceleração gráfica. Sem GPU, prefira Baixo ou o canal tradicional. [Medições e capturas](TESTING.md).

## Novidades na versão 1.2.0 publicada

**Histórico publicado: 1.2.0.** O [workflow obrigatório](https://github.com/labarro/Voxy/actions/runs/43309471907) concluiu testes, build, catálogo assinado, verificação do executável empacotado e [publicação](https://github.com/labarro/Voxy/releases/tag/v1.2.0). Instalador, blockmap, manifesto, checksum e catálogo foram baixados e verificados; assinatura Ed25519, hashes, notas e endpoint público correspondem à 1.2.0. [Evidência](evidence/publication-1.2.0.json).

Lounge e Cinema com arquitetura de 26 × 24 metros e móveis reconstruídos, sem duplicação de assento/encosto. O Lounge separa áreas de TV, conversa e sinuca; o Cinema oferece corredores central, laterais e entre fileiras. Personagens usam modelos articulados próprios, detalhes faciais aderentes à cabeça e roupas/cabelos com silhuetas diferentes.

Sinuca **Rotação 7** para dois participantes: mire na mesa, ajuste a força e jogue por turnos. O host calcula colisões, caçapas, faltas e placar; os clientes recebem o mesmo estado. Aproxime-se da mesa e pressione **E**, ou abra **Sinuca**. Sair da partida ou do modo 3D reinicia o jogo. [Regras e controles](SALAS-3D.md).

Criador com doze cabelos, oito peças superiores, três peças inferiores e três calçados, cores independentes, barba/bigode, rosto e proporções, acessórios combináveis, zoom, desfazer e seis visuais salvos localmente. Emotes e cigarro virtual são sincronizados; a exibição de cigarro/fumaça pode ser desativada nas preferências. [Modelagem e licenças](ASSETS-3D.md) · [Validação e limites](TESTING.md).

Voz por proximidade, PTT, controles de áudio, TV, webcam, modo tradicional e fullscreen continuam usando a arquitetura existente. WebGL 2 é necessário. Sinuca e novos campos exigem host/participantes 1.2.0; hosts antigos preservam os campos básicos. Testes com mídia sintética e renderização local não substituem avaliação em diferentes GPUs, microfones e computadores. Saída: `release/1.2.0/`.

## Versão 1.1.0

A 1.1.0 introduziu os modelos CC0 locais, o criador com preview 3D, câmera suave, fullscreen, modo assistir e persistência tolerante a bloqueios transitórios no Windows. A 1.2.0 amplia e corrige essa implementação.

## Novidades na versão 1.0.0

**Histórico: 1.0.0.** O [Actions da release](https://github.com/labarro/Voxy/actions/runs/43038013587) concluiu os testes, a geração do instalador e dos metadados assinados, os testes do executável e de duas instâncias com salas 3D, e a [publicação dos arquivos](https://github.com/labarro/Voxy/releases/tag/v1.0.0). Na publicação da 1.0.0, o canal público entregava essa versão; assinatura Ed25519, manifesto e hashes do instalador e do blockmap foram conferidos. [Evidência da publicação](evidence/publication-1.0.0.json).

Salas 3D opcionais integradas aos canais de voz: lounge com sofás, cadeiras, puffs e iluminação aconchegante, e cinema com assentos em fileiras e tela grande. O host escolhe o ambiente ao gerenciar os canais. Alterne entre 3D e visualização tradicional sem sair da chamada. Personagens têm cabelo, pele, roupa, cores e acessórios salvos no perfil, movimento por teclado, câmera com rotação/zoom, animações e assentos exclusivos.

A voz recebida usa atenuação por distância e panorama estéreo configuráveis, preservando mute, Deafen, PTT e volumes individuais. A TV utiliza o compartilhamento existente, com seletor e ampliação; webcams ficam na galeria integrada. Qualidade baixa/média/alta, carregamento sob demanda e fallback gráfico mantêm o modo tradicional disponível. [Como usar, arquitetura e limitações](SALAS-3D.md).

Requer WebGL 2 para o 3D. Testes sintéticos não substituem validação com GPUs, microfones e computadores reais. A rede continua sendo P2P pela rede privada/VPN; esta atualização não implementa conexão pública sem VPN. Saída de distribuição: `release/1.0.0/`.

## Correções anteriores incluídas na 1.0.0

O [plano da versão 1.0](PLANO-1.0.md) reúne os critérios de estabilidade e a proposta de conexão pela internet sem VPN, com pesquisa de cotas gratuitas e benefícios estudantis. É planejamento, sem implementação ou lançamento dessas propostas.

As correções locais que estavam em preparação para 0.8.1 estão incluídas no código 1.0.0. A entrada anterior permanece no histórico de notas.

Identidade, ícone e comando de reabertura explícitos no Windows, reparo do atalho Voxy e recriação da entrada do Menu Iniciar pelo instalador. A abertura manual mostra a janela mesmo com início minimizado configurado; o login automático continua usando `--start-minimized`. Desenvolvimento usa nome, identificação e pasta de dados próprios, preservando os dados da instalação em `%APPDATA%/voxy-desktop`.

O teste do pacote passa a conferir os metadados do executável, nome em execução e alvo/ícone/AppUserModelID de um atalho Windows isolado. [Verificações](TESTING.md).

## Novidades na versão 0.8.0

**Histórico: 0.8.0.** O [Actions da release](https://github.com/labarro/Voxy/actions/runs/40116916004) concluiu com sucesso os testes, o instalador, os metadados assinados e o teste do executável empacotado. [Release e arquivos anteriores](https://github.com/labarro/Voxy/releases/tag/v0.8.0). Para os recursos atuais, use a 1.0.0.

Compartilhamento com exclusão do áudio do Voxy, atalhos globais de mute e Deafen (combinações e Mouse 4/5), restauração do mute anterior e sons/indicadores próprios. A barra de título acompanha o tema e preserva os controles nativos do Windows. Configure em **Configurações → Atalhos** e **Notificações**.

A central reúne menções, respostas, DMs e amizades, com histórico persistente, leitura, indicadores e navegação. Inclui alertas do Windows, tipos/sons configuráveis, silêncio por servidor/canal e Não Perturbe temporário. PiP nativo mantém tela ou webcam sempre no topo. A bandeja preserva a chamada e oferece abrir, mute, Deafen e sair; inicialização automática, início minimizado e comportamento do X ficam em **Configurações → Windows**. [Guia de notificações, PiP e Windows](NOTIFICACOES-E-WINDOWS.md).

O áudio seguro requer Windows build 20348 ou superior (Windows 11). Em sistemas anteriores, compartilhe apenas vídeo. A captura inclui os demais sons do computador: escolher uma janela limita o vídeo, sem isolar o áudio daquele processo. Silencie outros aplicativos no mixer para ouvi-lo isoladamente. [Detalhes, limitações e validação](AUDIO-E-CONEXAO.md).

## Novidades na versão 0.7.0

Configurações por categoria, temas e cor principal, capa e cor do nickname, cargos, mini perfis, amigos com chamadas privadas, respostas/menções/reações, histórico paginado e grade simultânea de telas e webcams. A captura passa a solicitar normalização nativa de voz e os avisos do PTT têm sons locais próprios. [Guia dos recursos e das verificações](SOCIAL-E-PERSONALIZACAO.md).

A **0.7.0 permanece no histórico**, com instalador e notas preservados. [Release e arquivos](https://github.com/labarro/Voxy/releases/tag/v0.7.0) · [Actions concluído com sucesso](https://github.com/labarro/Voxy/actions/runs/40014696269). Para usar os recursos atuais, atualize o host e os participantes para 1.0.0.

## Novidades na versão 0.6.0

Áudio avançado com teste privado, PTT por Mouse 4/5, reconexão ao canal de voz, menu compacto e volumes individuais até 200%, novos sons de transmissão e links clicáveis. [Guia de áudio e reconexão](AUDIO-E-CONEXAO.md). A versão anterior permanece no [histórico de releases](https://github.com/labarro/Voxy/releases/tag/v0.6.0).

## Novidades na versão 0.5.0

Presença Online/Ausente/Ocupado, DMs com histórico local e não lidas, servidores salvos na barra esquerda e navegação direta das novidades para os canais. As fotos dos servidores agora ocupam todo o botão. [Guia de conversas e status](CONVERSAS-E-STATUS.md).

A versão 0.5.0 está publicada no GitHub Releases e disponível pelo atualizador automático. Para DMs e presença compartilhada, atualize o host e os participantes que usarão esses recursos.

## Sua sala, no seu computador

**Na versão atual 1.0.0:** lounge e cinema 3D opcionais, personagens personalizáveis, voz por proximidade e TV virtual, além de captura com exclusão do áudio do Voxy, atalhos de mute/Deafen, notificações persistentes, PiP e bandeja, perfis e temas, cargos, amigos, chamadas privadas, chat com respostas e reações, grade de telas/webcams e atualizações remotas assinadas. Versões até 0.3.0 não têm o novo contrato de mídia e não podem entrar nesta sala.

O Voxy reúne conversas e transmissões em servidores privados com canais de texto e voz. Um amigo hospeda a sala, compartilha um convite e os demais entram pela rede Radmin VPN. A mídia circula diretamente entre os participantes, usando WebRTC.

Sem VPS, banco hospedado ou assinatura do Voxy. O host guarda servidores e histórico; cada pessoa mantém seu perfil e suas preferências no próprio computador. A sala comporta **até dez participantes, incluindo quem hospeda**.

## O que você pode fazer

|                                   | Recursos                                                                                                                     |
| :-------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| 📹 **Usar sua webcam**            | Escolha a câmera, ligue ou desligue, veja os participantes e amplie em fullscreen, sem interromper a tela ou a voz.          |
| 🏠 **Voltar aos amigos**          | Home com servidores recentes persistentes, disponibilidade e reconexão com convite protegido no Windows.                     |
| 📰 **Acompanhar as versões**      | Canal global Novidades do Voxy, com data, funcionalidades, melhorias e correções, inclusive offline.                         |
| 🖥️ **Compartilhar a tela**        | Escolha um monitor ou janela, ajuste a qualidade e transmita enquanto conversa. Pare e reinicie sem sair da chamada.         |
| 🎙️ **Conversar por voz**          | Push-to-Talk com tecla configurável, mute, seleção de dispositivos, volume de entrada e filtro por sensibilidade.            |
| 🎧 **Controlar o que ouve**       | Volume salvo por participante, mute local pelo clique direito e volume independente para a transmissão.                      |
| ✉️ **Conversar em privado (0.5)** | DMs por sala com histórico local, imagens, edição/exclusão e mensagens não lidas.                                            |
| 🟢 **Definir presença (0.5)**     | Online, Ausente ou Ocupado, com preferência salva e sincronização entre participantes.                                       |
| 💬 **Trocar mensagens**           | Histórico persistente, edição e exclusão das próprias mensagens, imagens com prévia e ampliação.                             |
| 👤 **Usar seu perfil**            | Nome, foto do computador ou avatar em emoji — incluindo 👴.                                                                  |
| 🔴 **Acompanhar a chamada**       | Atividade de voz real, ícones de mute e áudio silenciado, selo **AO VIVO** e sons opcionais de entrada, saída e transmissão. |
| ⛶ **Assistir em fullscreen**      | Player sem bordas, ajuste de enquadramento e HUD que se oculta após 2,5 segundos de inatividade.                             |
| 📦 **Atualizar sem recomeçar**    | Busca e download automáticos, reinício escolhido pelo usuário, backup e novidades por versão.                                |

## Comece com seus amigos

### 1. Instale o Voxy

Baixe o instalador e o checksum na [release oficial 1.0.0](https://github.com/labarro/Voxy/releases/tag/v1.0.0), ou receba os mesmos arquivos de quem mantém o projeto:

```text
Voxy-Setup-1.0.0-x64.exe
SHA256SUMS.txt
```

Execute o instalador e conclua a instalação. **Os amigos não precisam instalar Node.js.** Todos devem usar a mesma versão para os recursos novos funcionarem corretamente.

O instalador publicado também foi baixado e verificado em `release/1.0.0/Voxy-Setup-1.0.0-x64.exe`. Essa pasta é local e não é versionada no Git. O executável não tem assinatura Authenticode; o Windows pode mostrar editor desconhecido. Os metadados de atualização têm assinatura Ed25519. Confira a procedência e o SHA-256 do arquivo recebido.

### 2. Conecte a rede

Instalem o [Radmin VPN](https://www.radmin-vpn.com/) e entrem na mesma rede. Uma pessoa cria a rede; os amigos entram com o nome e a senha. Confirmem que todos aparecem online.

Não é necessário instalar Radmin Server ou Radmin Viewer. O convite do Voxy é uma autorização separada da senha da rede VPN.

### 3. Hospede e convide

1. Abra o Voxy e configure nome, foto ou emoji e dispositivos na engrenagem.
2. Clique em **Hospedar sala** e selecione seu endereço Radmin `26.x.x.x`.
3. Mantenha a porta `43120` ou escolha outra disponível.
4. Use **Copiar convite** e envie o texto aos amigos por um meio confiável.
5. Os amigos escolhem **Entrar em sala** e colam o convite completo.

```text
voxy://26.12.34.56:43120/<segredo-de-64-caracteres>
```

`127.0.0.1` serve apenas para testes no mesmo computador. O convite deve ser colado no Voxy; ele não abre o aplicativo automaticamente.

### 4. Entre na voz e compartilhe

Todos entram no mesmo canal de voz e permitem o microfone. O primeiro servidor já inclui `geral` e `Sala dos amigos`.

Para transmitir, use **Compartilhar tela**, selecione a fonte e a qualidade e inicie. Os amigos clicam em **Assistir à tela**. Fechar o player mantém a conversa; **Parar transmissão** encerra apenas o compartilhamento. O host também pode criar, renomear e excluir servidores e canais.

→ [Passo a passo completo de instalação e conexão](INSTALACAO-E-CONEXAO.md)

## Atualizações sem perder seus dados

A partir da 0.4.0 instalada, o Voxy consulta e baixa versões publicadas automaticamente, mostra o progresso e oferece **Reiniciar e atualizar**. O canal de distribuição já está publicado e validado.

Perfil, volumes, preferências e histórico ficam separados dos arquivos do programa. O fluxo iniciado pelo aplicativo cria um backup antes de executar o instalador. **Não é necessário desinstalar a versão anterior.**

O endpoint em **devbarros.com**, na Vercel, aponta para publicações do GitHub Releases. Os metadados são assinados com Ed25519 e o pacote é conferido antes da instalação. O download pode ser diferencial. Ao atualizar o host, a sala será encerrada temporariamente. Versões até 0.3.0 precisam receber a 1.0.0 uma última vez pelo instalador; o seletor manual permanece como alternativa.

→ [Guia para atualizar sem perder dados](GUIA-DE-ATUALIZACAO.md) · [Configurar domínio e publicação automática](ATUALIZACOES-REMOTAS.md)

## Áudio e tela do seu jeito

<details>
<summary><strong>Webcam, imagem do servidor e servidores recentes</strong></summary>

Dentro da chamada, clique em **Ativar câmera**, selecione o dispositivo e use **Ligar câmera selecionada**. **Trocar câmera** muda a fonte e **Desligar câmera** encerra a captura sem afetar voz ou tela. As webcams aparecem em uma grade; use **Ampliar câmera** para abrir o player com fullscreen e HUD por inatividade. A webcam não captura áudio: a conversa continua usando o microfone configurado. A câmera nunca é religada automaticamente após desconectar.

Em **Gerenciar servidor e canais**, o criador pode adicionar, alterar ou remover a imagem do servidor. Os demais podem visualizá-la. Servidores antigos sem criador registrado são atribuídos ao perfil do host na primeira abertura da sala após migrar.

**Home** mantém até 40 servidores recentes mesmo com o Radmin desligado, verifica disponibilidade ao abrir, voltar ao foco e a cada 30 segundos e permite atualizar a consulta manualmente. **Reconectar** usa o convite protegido no Windows; **Hospedar novamente** reabre sua própria sala quando o endereço salvo está disponível. Remover um recente apaga somente o acesso local. “Fora de alcance” não distingue host fechado, VPN desconectada e bloqueio de firewall. IP ou segredo alterado exige um novo convite.

**Novidades do Voxy**, no ícone de megafone da barra de servidores, fica disponível independentemente da sala. O histórico instalado é combinado com o catálogo remoto assinado e guardado em cache para consulta offline.

</details>

<details>
<summary><strong>Microfone, Push-to-Talk e sensibilidade</strong></summary>

Na engrenagem, ative o Push-to-Talk, clique em **alterar tecla**, pressione a tecla desejada e salve. Letras, números, F1–F24, modificadores, navegação, pontuação e teclado numérico são aceitos conforme o teclado Windows. É uma tecla individual, sem combinações; Fn e atalhos interceptados pelo sistema podem não funcionar. O mute manual tem prioridade. Se o leitor global falhar, o microfone permanece fechado nesse modo.

O **Volume de entrada** vai de 0 a 200%. Comece em 100% e use o medidor durante a chamada. Ative a **detecção de voz** e escolha um **Limite de ativação** acima do ruído ambiente e abaixo da sua voz. Mais perto de −70 dBFS é mais sensível; mais perto de −10 exige som forte.

O filtro mede intensidade, sem reconhecer fala: ruídos fortes também podem passar. A detecção vem desligada por padrão para preservar perfis antigos. Nesta compilação em desenvolvimento, o ajuste automático de voz do Chromium é solicitado como ativado por padrão; pode ser desativado em **Áudio e Voz**. Drivers e melhorias do Windows também podem aplicar processamento próprio.

Alterações são aplicadas ao salvar. Nomes de dispositivos podem aparecer somente após permitir o microfone; a seleção de saída depende do suporte de `setSinkId`.

</details>

<details>
<summary><strong>Volumes, mute local e notificações</strong></summary>

O volume de cada voz fica no cartão e é salvo por perfil. Clique com o botão direito no cartão ou no nome da lateral e escolha **Mutar voz para mim**. **Ouvir voz novamente** restaura a voz no volume anterior. Os demais participantes não são afetados.

O áudio da transmissão tem volume e mute próprios no player. O fone cortado identifica quem silenciou a recepção da chamada; o volume cortado em âmbar mostra seu mute local. O mute do microfone desativa a track enviada; a atividade de voz é medida pelo áudio real.

Sons diferentes avisam entrada, saída e início de transmissão. Eles podem ser desligados nas configurações e respeitam o áudio silenciado.

</details>

<details>
<summary><strong>Qualidade, fullscreen e áudio do sistema</strong></summary>

| Qualidade      | Teto de bitrate por espectador |
| :------------- | -----------------------------: |
| 720p · 15 FPS  |                       1,8 Mbps |
| 720p · 30 FPS  |                         3 Mbps |
| 1080p · 30 FPS |                         5 Mbps |
| 1080p · 60 FPS |                         8 Mbps |

Resolução e FPS são objetivos, sujeitos à fonte, ao hardware e à conexão. Em uma sala com dez pessoas, transmitir a 5 Mbps para nove espectadores pode exigir aproximadamente **45 Mbps de upload**, além de áudio e overhead. A qualidade pode mudar durante a transmissão; o diagnóstico mostra os valores efetivos quando disponíveis.

No fullscreen, **Ajustar à janela** preserva a imagem inteira; **Preencher player** ocupa a área com recorte quando as proporções diferem. A HUD e o cursor somem após 2,5 segundos sem interação e reaparecem ao mover o mouse.

O áudio compartilhado é opcional e vem desligado. Na 0.8.0, o loopback exclui o áudio do Voxy, inclusive as vozes recebidas, em Windows build 20348 ou superior. Inclui os demais aplicativos, mesmo ao escolher uma janela; não isola um processo externo. Sistemas sem suporte ou tracks sem confirmação da exclusão transmitem somente vídeo. A reprodução audível entre máquinas e o eco acústico do microfone ainda exigem validação humana.

Cada pessoa pode transmitir e escolher qual tela assistir. Somente o áudio da tela selecionada é reproduzido; transmissões simultâneas de fontes diferentes ainda precisam de validação manual.

</details>

<details>
<summary><strong>Fotos de perfil, imagens e mensagens</strong></summary>

Use **Engrenagem → Escolher foto do computador** para selecionar PNG, JPEG ou WebP de até 5 MB, 8192 px por dimensão e 24 megapixels. O aplicativo faz um recorte central quadrado e reduz para 128×128. Salve para aplicar; escolha um emoji e salve para remover a foto. A miniatura é compartilhada com os membros da sala.

No chat, use **Enviar imagem** ou cole uma imagem PNG, JPEG ou WebP de até 2 MB, 8192 px por dimensão e 24 megapixels. Há prévia, remoção antes de enviar e ampliação. As imagens ficam no banco do host e são carregadas conforme aparecem no histórico.

Suas mensagens oferecem **Editar** e **Excluir**, com confirmação de exclusão e indicação de edição. Editar a legenda preserva a imagem; excluir a mensagem remove também o anexo.

</details>

## Como funciona

```mermaid
flowchart LR
    H["Computador host<br/>Sala + histórico + participante"]
    A["Amigo A"]
    B["Amigo B"]
    H <-->|"Sinalização + WebRTC"| A
    H <-->|"Sinalização + WebRTC"| B
    A <-->|"WebRTC"| B
```

O exemplo mostra três computadores na mesma rede privada; o limite é dez. **Socket.IO** sincroniza a sala e troca a sinalização. **WebRTC mesh** envia voz e tela entre os participantes do mesmo canal. O host também participa da chamada, mas não retransmite a mídia dos outros.

| Camada                  | Tecnologia                                          |
| :---------------------- | :-------------------------------------------------- |
| Desktop                 | Electron                                            |
| Interface               | React, TypeScript, Vite, Tailwind CSS e Lucide      |
| Comunicação             | WebRTC nativo e Socket.IO                           |
| Persistência            | SQLite com sql.js/WASM                              |
| Rede entre computadores | Radmin VPN ou LAN privada acessível                 |
| Distribuição            | electron-builder e instalador NSIS para Windows x64 |

## Desenvolvimento

Requisitos: **Windows x64, Node.js 24 LTS e npm**. As versões resolvidas das dependências estão no lockfile.

```powershell
git clone https://github.com/labarro/Voxy.git
cd Voxy
npm ci
npm run dev
```

O comando inicia Vite em `127.0.0.1:5173` e abre o Electron. O renderer tem atualização automática; mudanças no main ou preload exigem reiniciar o comando. A ponte de desktop é necessária, portanto abrir apenas o Vite no navegador não executa o aplicativo completo.

| Comando         | O que faz                                       |
| :-------------- | :---------------------------------------------- |
| `npm run dev`   | Executa o ambiente de desenvolvimento.          |
| `npm run build` | Verifica TypeScript e gera o build de produção. |
| `npm start`     | Abre o último build no Electron.                |
| `npm run dist`  | Gera o instalador Windows x64 e seu SHA-256.    |
| `npm run pack`  | Gera a pasta do executável sem instalador.      |

Cada empacotamento usa uma pasta `build-*` nova. Quando autorizado e executado, `release/1.2.0/latest-build.json` identificará a pasta final da compilação local; nenhum pacote 1.1.0 foi gerado nesta preparação. Para distribuir sem instalador, copie a pasta `win-unpacked` inteira. O ícone original pode ser reproduzido com `node scripts/icon.mjs`. As regras obrigatórias para atualizar README, patch notes e versão estão em [AGENTS.md](AGENTS.md).

[`.env.example`](.env.example) documenta a variável opcional `VOXY_DATA_DIR`. O aplicativo não carrega `.env` automaticamente. Para publicar atualizações, configure o segredo de assinatura descrito em [ATUALIZACOES-REMOTAS.md](ATUALIZACOES-REMOTAS.md); clientes não precisam de credenciais.

### Testes e validação

| Comando                   | Cobertura                                                                                     |
| :------------------------ | :-------------------------------------------------------------------------------------------- |
| `npm test`                | Contratos, persistência, autorização, migrações e atualizações.                               |
| `npm run test:microphone` | Ganho e detecção com Web Audio real e fonte de teste.                                         |
| `npm run test:ptt`        | Pressionar e soltar teclas globais no Windows.                                                |
| `npm run test:ux`         | Navegação, presença, DMs isoladas, notificações, leitura e reconexão offline em três janelas. |
| `npm run test:media`      | Mesh de dez clientes, áudio, vídeo e reconexões.                                              |
| `npm run test:desktop`    | Integração com três janelas Electron e captura nativa.                                        |
| `npm run test:social`     | Temas, capas, cargos, amigos, chamadas privadas, respostas, menções, reações e busca.           |
| `npm run test:gallery`    | Grade simultânea de telas/webcam, ampliação, controles e suspensão em segundo plano.           |
| `npm run test:rooms3d` | Cenários, câmera, assentos, criador, TV, fullscreen, áudio espacial e fallback gráfico. |
| `npm run test:rooms3d:app` | Dois clientes Electron com host, perfis sincronizados, chamada preservada e TV via WebRTC. |
| `npm run test:rooms3d:visual` | Capturas de frente/lado/costas, catálogo de 12 cabelos, assentos e câmera. |
| `npm run test:rooms3d:performance` | Dez avatares em três qualidades; `-- --gpu` usa a GPU, `-- --baseline` usa todos os módulos da tag 1.2.0. |
| `npm run test:controls`   | Combinação global, Mouse 4, segundo plano, mute/Deafen e barra Kuromi.                          |
| `npm run test:capture`    | Loopback real de janela/monitor: tons sintéticos de processos distintos e exclusão do Voxy.   |
| `npm run test:system`     | Central, navegação, leitura, PiP local/remoto e bandeja em duas instâncias Electron.             |
| `npm run test:dev`        | Vite, React Refresh e preload.                                                                |
| `npm run test:packaged`   | Executável empacotado após `npm run dist`, com persistência entre reinícios.                  |

Os testes de navegador usam Microsoft Edge instalado. `test:desktop` utiliza microfone e captura de desktop reais, com perfis isolados em `test-results/`; execute em um desktop de teste sem conteúdo sensível aberto. Fontes sintéticas são usadas somente nos testes.

**Validado na linha 0.4:** 18 testes de serviço/contratos, 45 pares WebRTC, áudio nos 90 sentidos e vídeo para nove espectadores em dois ciclos. Captura nativa e interface foram verificadas com três instâncias Electron locais; o executável empacotado foi aberto duas vezes para verificar persistência e novidades.

A release **0.7.0** foi gerada e publicada pelo GitHub Actions, incluindo teste do executável empacotado e persistência. Seus 29 testes de contratos passaram no CI; os resultados permanecem registrados no histórico de validação.

Na **0.8.0 publicada**, passaram 34 testes, build, captura real com tons sintéticos, controles globais, notificações/PiP/bandeja, áudio/reconexão, UX, desktop, grade e mídia com dez clientes. O pacote local e o executável empacotado no CI passaram no teste de persistência. Os cinco arquivos da release estão públicos; assinatura Ed25519, hash do manifesto e checksum do instalador foram conferidos no canal de atualização. Não houve instalação NSIS pessoal. [Evidências e limites das verificações](TESTING.md).

**Validação ainda pendente:** dez computadores físicos pelo Radmin, avaliação humana de áudio em ambiente ruidoso, desempenho prolongado, atalhos com programas elevados e instalação NSIS sobre uma instalação pessoal existente.

→ [Resultados, evidências e roteiro de testes manuais](TESTING.md)

## Conexão, dados e limites

<details>
<summary><strong>Radmin, firewall e diagnóstico</strong></summary>

Hospede exclusivamente no IP Radmin quando for conectar pela VPN. O Voxy prioriza endereços `26.x.x.x` de adaptadores com Radmin no nome; se o adaptador foi renomeado, restaure um nome contendo Radmin e confira o IP. A faixa 26/8 é uma exceção específica da VPN, não uma faixa privada RFC1918.

A sinalização usa TCP na porta escolhida e apenas no endereço de escuta. WebRTC usa portas UDP locais dinâmicas. Radmin e Firewall do Windows precisam permitir esses fluxos entre os amigos. Não abra portas no roteador nem exponha o host publicamente. Restrinja as permissões ao executável, à interface Radmin e aos IPs do grupo; em desenvolvimento, o executável é `node_modules/electron/dist/electron.exe`.

Use `ping IP_RADMIN_DO_AMIGO` para investigar a rede e `Test-NetConnection IP_RADMIN_DO_HOST -Port 43120` para verificar a sinalização TCP. Ping bloqueado pode ser uma restrição de ICMP; TCP acessível não garante que a mídia funcione.

O botão de rede do Voxy mostra conexão, ICE, signaling, codec, bitrate, resolução/FPS, perdas e RTT quando o Chromium os fornece. Após perder a sessão, entre novamente na voz; microfone e tela não são reabertos silenciosamente.

O MVP exige convite com IPv4 e segredo; não aceita endereço sem segredo, DNS ou IPv6. Consulte também o [suporte oficial do Radmin VPN](https://www.radmin-vpn.com/help/index.html).

</details>

<details>
<summary><strong>Onde ficam os dados e como fazer backup</strong></summary>

Os dados ficam em `%APPDATA%\voxy-desktop`, separados da instalação:

| Arquivo                | Conteúdo                                                              |
| :--------------------- | :-------------------------------------------------------------------- |
| `room.sqlite`          | Servidores, canais, mensagens e imagens do host.                      |
| `direct-inbox.json`    | Histórico local e marcadores de leitura de conversas privadas.        |
| `profile-identity.bin` | Identidade do dispositivo protegida pelo Windows; incluída no backup. |
| `profile.json`         | Perfil e preferências locais.                                         |
| `host-secret.bin`      | Segredo do convite protegido pelo armazenamento seguro do Windows.    |
| `diagnostics.log`      | Logs de conexão sem convites, tokens, SDP ou conteúdo de mensagens.   |

`VOXY_DATA_DIR` pode substituir a pasta durante testes. Não use duas instâncias no mesmo perfil. Para backup manual, feche o aplicativo e copie a pasta de dados; histórico e perfil não são criptografados. O fluxo de atualização pelo aplicativo também cria backup antes de instalar.

O host recupera os servidores ao hospedar novamente. Clientes mantêm perfil e dispositivos e salvam convites dos servidores recentes com proteção do Windows. Se um convite vazar, feche o host, remova apenas `host-secret.bin` e hospede novamente para gerar outro segredo. Preserve `room.sqlite` para manter o histórico.

</details>

### Limites que vale conhecer

- **O host precisa permanecer aberto.** Fechá-lo encerra a sala; não há migração automática para outro computador.
- **A conectividade depende da rede.** Não há STUN/TURN ou relay de mídia no aplicativo. Sem caminho ICE entre os pares, a chamada pode falhar.
- **DMs dependem do host.** O texto fica em cache offline; anexos e novos envios precisam de conexão à sala. O host pode ler as mensagens, e não há criptografia ponta a ponta. Veja [privacidade e identidade](CONVERSAS-E-STATUS.md).
- **O convite dá acesso à sala.** Compartilhe-o apenas com pessoas confiáveis. Nome e avatar não são identidades verificadas; não há conta individual ou expulsão por usuário.
- **O histórico pertence ao host.** Clientes não mantêm uma réplica persistente. A interface carrega as últimas 500 mensagens por canal; as anteriores permanecem no SQLite, sem paginação.
- **Windows 10/11 x64 são os alvos.** A execução foi validada no Windows build 26200, sem teste em uma instalação limpa de Windows 10.

Não há bots, sincronização offline, anexos de outros formatos ou assinatura de código. Consulte [arquitetura e segurança](ARCHITECTURE.md) para os detalhes.

## Documentação

| Guia                                            | Conteúdo                                                            |
| :---------------------------------------------- | :------------------------------------------------------------------ |
| [Instalação e conexão](INSTALACAO-E-CONEXAO.md) | Arquivos para enviar aos amigos, Radmin e primeira chamada.         |
| [Publicação remota](ATUALIZACOES-REMOTAS.md)    | Domínio Vercel, GitHub Actions, assinatura e download diferencial.  |
| [Atualizações](GUIA-DE-ATUALIZACAO.md)          | Atualizar sem desinstalar, backups e distribuição de novas versões. |
| [Arquitetura](ARCHITECTURE.md)                  | Host local, WebRTC mesh, persistência e segurança.                  |
| [Testes](TESTING.md)                            | Verificações executadas, evidências e validações pendentes.         |
| [Análise de interface](ANALYSIS.md)             | Análise com REA, decisões de experiência e limites de acesso.       |

---

<div align="center">
  <sub>Voxy · Uma sala para conversar, mostrar e ficar por perto.</sub>
</div>
