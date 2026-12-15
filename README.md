# Blocos animados da InovaEquip para o Wix

Páginas pequenas e independentes, uma por bloco. No Wix, cada uma entra como **Incorporar site** (iframe com endereço), por exemplo:
`https://inovaequipcomodatos-lang.github.io/<repositório>/cenas.html`

Todas têm `noindex`, não têm rolagem e usam caminhos relativos. O fundo é transparente. Para pintar o fundo com a cor da seção do Wix, acrescente `?fundo=` e a cor sem o `#`. Exemplo: `fila.html?fundo=EEF1F4`. O `3d.html` tem fundo branco.

| Página | O que mostra | Iframe no computador | Iframe no celular |
|---|---|---|---|
| `cenas.html` | As 5 cenas do topo, com o gráfico de cada exame na tela do computador. Trocam a cada 3 s | 1280 × 800 (altura = largura ÷ 1,6) | 320 × 200 |
| `exames.html` | O monitor dos 5 exames, com as abas. O título "Veja cada exame funcionando" e a linha de apoio ficam no Wix, como texto | 640 × 513 | 320 × 343 |
| `3d.html?modelo=contec-ecg90a` | O aparelho em 3D, com o botão "Comparar tamanho" | 400 × 300 (altura = largura × 0,75) | 320 × 240 |
| `3d.html?modelo=contec-ecg90a,ecafix-12s-pc` | O mesmo, com os botões para trocar entre dois modelos | 400 × 344 | 320 × 284 |
| `defeitos.html` | Os 5 painéis de defeito (seção "aparelho parado") | 1100 × 907 | um iframe por painel: `defeitos.html?exame=ecg` (ou `espiro`, `holter`, `mapa`, `eeg`), 320 × 432 |
| `fila.html` | A fila de bolinhas que conta até 150 pacientes remarcados | 620 × 245 | 320 × 185 |

Os modelos aceitos no `3d.html` são estes:

- `contec-ecg90a`, `ecafix-12s-pc` (ECG)
- `contec-sp80b`, `mir-minispir` (espirometria)
- `contec-tlc9824` (Holter)
- `contec-abpm50` (MAPA)
- `contec-kt88`, `vertex-sc823` (EEG)

Os blocos pausam quando saem da tela. Com "reduzir movimento" ligado no aparelho da pessoa, aparece uma imagem parada.

## Arquivos

- `estilo.css`: o estilo do site.
- `monitor-exames.js`: desenhos dos 5 exames.
- `cenas-topo.js`: troca das cenas.
- `monitor-defeito.js`: painéis de defeito e a fila.
- `visualizador3d.js`: o 3D, com o three.js já dentro.
- `fotos/`: as cenas e as fotos dos aparelhos, mostradas enquanto o 3D carrega.
- `modelos3d/`: os modelos 3D em `.glb`.
