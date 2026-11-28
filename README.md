# Suki Doces · App Mobile

Aplicativo mobile da **Suki Doces**, uma loja de doces artesanais. O app permite explorar o catálogo, montar o carrinho, finalizar a compra e acompanhar os pedidos, tudo conectado à [API em NestJS](#api-back-end) do projeto.

Feito com **React Native + Expo** como parte do Projeto Integrador (PI) do curso de Tecnologia em Sistemas para Internet do Senac. O projeto tem três frentes: design no Figma, app mobile (este repositório) e back-end.

## Funcionalidades

- **Início** com carrossel, destaques, mais vendidos, lançamentos e compra rápida.
- **Catálogo** com busca e categorias.
- **Login e cadastro**, com sessão guardada de forma segura no aparelho.
- **Carrinho** sincronizado com o servidor (o que é adicionado no site também aparece no app).
- **Checkout** com consulta de CEP, frete calculado pela API, cupom de desconto e pagamento por Pix, cartão ou boleto.
- **Pedidos** com status (pendente, pago, enviado, entregue, cancelado), pagamento e cancelamento. A tela se atualiza sozinha enquanto está aberta.
- **Contato** com formulário validado e histórico das mensagens enviadas.
- **História** da marca em linha do tempo.

## Tecnologias

| Área | Tecnologia |
| --- | --- |
| Framework | React Native 0.88 com Expo (SDK 58) |
| Linguagem | TypeScript |
| Navegação | Expo Router (rotas baseadas em arquivos) e abas com barra inferior própria |
| Sessão | `expo-secure-store` no celular; `localStorage` no Expo Web |
| Visual | `expo-linear-gradient`, `expo-glass-effect`, `react-native-svg` |
| Back-end | API REST em NestJS (repositório separado) |

## Estrutura do projeto

```
src/
├── app/            # Telas (uma por arquivo): index, contact, history, login, cart, orders
├── components/     # Componentes por tela (home, contact, history, login) + layout e ui
├── constants/      # colors.ts (tokens do design system), navegação, dados da loja
├── hooks/          # useCart, useSession, useContactForm
├── interfaces/     # Tipos das telas e componentes
├── lib/            # Validações
├── services/       # api.ts (cliente HTTP) e um serviço por assunto
│                   #   auth, produtos, carrinho, pedidos, frete, contato
│                   #   session.ts (sessão) e cartStore.ts (estado do carrinho)
└── assets/         # Imagens e ícones
```

Algumas decisões do projeto:

- **Uma tela por arquivo** em `src/app/`, e o código que não é rota fica fora dessa pasta.
- **Serviços separados das telas.** As telas chamam `authService`, `cartService`, `orderService` etc., e só o `api.ts` conhece o `fetch`.
- **O servidor é a fonte da verdade do carrinho.** O `cartStore` guarda apenas a última leitura e avisa as telas quando ela muda.
- **O frete vem sempre da API**; o app só exibe o valor.
- **Identidade visual do Figma.** `constants/colors.ts` repete os tokens do design system (rosa `#E92290`, cacau `#201613`).

## Como rodar

### Pré-requisitos

- Node.js (versão LTS) e npm
- Back-end da Suki Doces rodando (veja [API (back-end)](#api-back-end))
- Um destes para abrir o app: emulador Android, simulador iOS, o app **Expo Go**/development build no celular, ou o navegador (Expo Web)

### Instalação

```bash
git clone <url-do-repositorio>
cd suki-doces-mobile-rn
npm install
```

### Variáveis de ambiente

Crie um arquivo `.env` na raiz com a URL da API:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000/suki-doces
```

Se a variável não existir, o app usa estes valores padrão:

| Onde o app roda | URL padrão |
| --- | --- |
| iOS, web | `http://localhost:3000/suki-doces` |
| Emulador Android | `http://10.0.2.2:3000/suki-doces` (o emulador enxerga o `localhost` do computador nesse endereço) |
| Celular físico | Use o IP do seu computador na rede, por exemplo `http://192.168.0.10:3000/suki-doces` |

> **Atenção:** tudo que começa com `EXPO_PUBLIC_` vai dentro do app e pode ser lido por qualquer pessoa. Nunca coloque senhas, chaves secretas ou segredos de serviços (como Cloudinary) no `.env` do mobile. O app só precisa da URL da API.

### Executar

```bash
npm start          # abre o servidor do Expo
npm run android    # abre no Android
npm run ios        # abre no iOS
npm run web        # abre no navegador
```

Depois de adicionar uma biblioteca com código nativo, o Expo Go pode não bastar. Nesse caso, use um development build (`npx expo run:android` ou `npx expo run:ios`).

### Qualidade do código

```bash
npx tsc --noEmit   # checagem de tipos
npx expo lint      # lint
npx expo-doctor    # diagnóstico de dependências
```

## API (back-end)

O app consome a API da Suki Doces, que usa o prefixo `/suki-doces`. Principais rotas usadas:

| Assunto | Rotas |
| --- | --- |
| Autenticação | `POST /usuario/login`, `POST /usuario/registro`, `POST /usuario/refresh`, `POST /usuario/logout` |
| Carrinho | `GET /carrinho`, `POST /carrinho/add`, `/carrinho/:id` (alterar e remover item), `DELETE /carrinho` |
| Pedidos | `POST /pedidos`, `GET /usuario/pedidos`, `POST /pedidos/:id/pagar` |
| Cupons | `POST /cupons/validar` |

Pontos de integração que valem conhecer:

- **Token de acesso e renovação.** O `api.ts` envia o token em cada requisição e renova o par de tokens quando necessário (o refresh token é de uso único). As rotas de login, cadastro e refresh nunca tentam renovar, para evitar loop.
- **Idempotência no checkout.** Cada compra envia um cabeçalho `Idempotency-Key`. Se a mesma requisição for repetida (rede instável, toque duplo), a API devolve o pedido original em vez de criar outro. A chave é renovada quando o destino muda.
- **Canal de venda.** O app se identifica como `mobile`, e o painel administrativo do site mostra "App" nos pedidos feitos por aqui.

## Telas

<!-- Adicione aqui os prints do app rodando, por exemplo em docs/screenshots/:
| Início | Carrinho | Pedidos |
| --- | --- | --- |
| ![Início](docs/screenshots/inicio.png) | ![Carrinho](docs/screenshots/carrinho.png) | ![Pedidos](docs/screenshots/pedidos.png) |
-->

## Design

O design foi criado no Figma, com um design system próprio (cores, tipografia, componentes e três plataformas: loja desktop, painel admin e app mobile).

- Cores principais: Brand 500 `#E92290`, Cacau 900 `#201613`, Cacau 600 `#533931`
- Tipografia do design system: Jost (interface) e Instrument Serif (campanhas)

## Equipe

<!-- Preencha com os nomes e as responsabilidades:
- [Nome]: Figma
- [Nome]: Mobile
- [Nome]: Back-end -->

## Licença

Distribuído sob a licença indicada no arquivo [LICENSE](LICENSE).
