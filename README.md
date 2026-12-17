# JUST DO IT

**Menos pensamento, mais ação.** Agenda e tarefas pessoais anti-procrastinação para Windows 11.
Offline, sem conta, sem assinatura. Tudo fica salvo no seu computador.

## Usar no dia a dia

1. Rode `release\JUST-DO-IT-Setup-1.1.1.exe` uma vez (instala no seu usuário, cria atalho na Área de Trabalho e no Menu Iniciar).
2. Abra pelo atalho **JUST DO IT**. Não precisa de terminal nem internet.

Prefere sem instalar? Use `release\JUST-DO-IT-Portatil-1.1.1.exe` (abre direto; um pouco mais lento para iniciar).

### Atalhos

| Tecla | Ação |
|---|---|
| `Ctrl+N` | Anotar algo rápido (Enter salva, Tab alterna Lista/Hoje) |
| `Ctrl+1` / `Ctrl+2` / `Ctrl+3` | Hoje / Semana / Lista |
| `Ctrl+,` | Configurações |
| `Ctrl+Z` | Desfazer a última exclusão |
| `Esc` | Fecha qualquer diálogo / encerra o temporizador |
| `Espaço` | Pausa/continua o temporizador |
| `Esc` (com alarme tocando) | Silencia o alarme |

## Onde ficam os dados e como fazer backup

- Dados: `%APPDATA%\JUST DO IT\data.json` (salvo automaticamente a cada alteração, de forma atômica).
- Versão anterior: `data.json.bak`. Cópias automáticas diárias: pasta `backups\` (últimos 14 dias).
- **Exportar**: ⚙ Configurações → *Exportar backup* → escolha onde salvar o `.json` (ex.: Google Drive/OneDrive).
- **Restaurar**: ⚙ Configurações → *Restaurar backup* → escolha o arquivo. Antes de substituir, o app guarda uma cópia do estado atual em `backups\antes-de-importar-*.json`, e o aviso na tela tem *Desfazer*.
- ⚙ → *Pasta de dados* abre a pasta direto no Explorer.

## Atualizar para uma nova versão

1. Dentro desta pasta, gere o instalador novo: dê dois cliques em `gerar-instalador.bat` (ou `npm run dist`).
2. Rode o novo `release\JUST-DO-IT-Setup-x.y.z.exe` por cima. Os dados ficam em `%APPDATA%` e são preservados.

## Para desenvolvimento

Requer Node.js 20+.

```
npm install          # uma vez
npm run app          # app desktop com recarga automática
npm run dev          # só a interface no navegador (dados no localStorage)
npm test             # testes de regras, datas, backup e armazenamento
npm run dist         # gera instalador + portátil em release\
node tests/e2e/restart.mjs "release/win-unpacked/JUST DO IT.exe"   # teste no exe real
```

### Arquitetura

- **Electron** (`electron/`): janela, arquivo de dados, diálogos de backup. Sem processos em segundo plano, sem atalhos globais.
- **React + TypeScript + Tailwind** (`src/`):
  - `lib/types.ts` modelo · `lib/logic.ts` regras (1+1+1, níveis do dia, recuperação) · `lib/store.ts` estado + salvamento automático · `lib/validate.ts` normalização/backup · `lib/date.ts` datas locais pt-BR.
  - `views/` as três telas · `components/` peças reutilizáveis (cartão de missão, editor, temporizador, recuperação…).
- **Armazenamento**: um JSON local em vez de SQLite — o volume de dados é pequeno, não exige compilação nativa e o backup é o próprio arquivo legível.

## Licença

Copyright (c) 2026 Bryan ([vbryanreis](https://github.com/vbryanreis)). Todos os direitos reservados.

Uso pessoal e gratuito permitido. **É proibido vender ou comercializar** o software, usá-lo em atividade com fins lucrativos ou distribuir versões modificadas. Veja os termos completos em [LICENSE.txt](LICENSE.txt).
