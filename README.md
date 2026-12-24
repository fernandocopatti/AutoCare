# AutoCare - reorganizacao inicial

Base: `index 1.html` original. A interface e o JavaScript foram extraidos sem alteracao de logica.

- `index.html`: estrutura principal
- `css/styles.css`: CSS extraido
- `js/app.js`: JavaScript original extraido
- `referencias/rodagem-original.html`: prototipo separado, ainda nao integrado
- `manifest.webmanifest`: manifesto inicial

## Teste
Sirva a pasta por HTTP local (por exemplo `python -m http.server 8000`) e abra `index.html`. Nao use dados reais antes de revisar autenticacao e seguranca.

## Pendente
- Testes funcionais de login, cadastro, veiculos, abastecimento, oficinas e backup.
- Implementar armazenamento offline robusto, sincronizacao e autenticacao no servidor.
- Integrar recursos do Rodagem apenas depois de corrigir a dependencia `window.storage` e chamadas de IA.
- O manifesto nao torna o aplicativo um Android AAB.
- Icones originais devem ser copiados para a raiz quando disponiveis.
