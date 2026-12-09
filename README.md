# Threebor: prévia do site

Página única, sem dependências. Publicada pelo GitHub Pages a partir da `main`.

- `index.html`: conteúdo e estilo.
- `app.js`: placa e simulador em 3D, mensagens do WhatsApp e rastreamento de origem. **Toda a configuração fica no bloco `CFG` no topo** (WhatsApp, horário, planilha, Pixel e GA4). Campo vazio = recurso desligado.
- `img/`: fotos.
- `tests/smoke.py`: teste automático (`python3 tests/smoke.py`). Rodar antes de publicar.

O site não guarda dado de visitante. Nunca colocar senha, token ou dado de cliente neste repositório: ele é público.
