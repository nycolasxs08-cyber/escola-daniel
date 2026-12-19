# Diário escolar – Colégio Batista de Itaitinga

Sistema de notas e faltas: diárias, parciais e prova bimestral, médias calculadas sozinhas, frequência por aula, boletim e cadastros. Turnos: manhã (7:00–11:00) e tarde (13:00–17:00).

É um site estático (HTML, CSS e JavaScript, sem build), hospedado na **Vercel**. Os dados e o login dos professores ficam no **Supabase**. Os dois têm plano gratuito, que dá e sobra para uma escola.

## Arquivos

| Arquivo | Para quê |
|---|---|
| `index.html` | As telas do sistema e a tela de login |
| `style.css` | O visual (cores do brasão) |
| `app.js` | Toda a lógica: cálculo das médias, notas, frequência, boletim |
| `config.js` | **Você edita:** a URL e a chave do Supabase |
| `crest.jpg` | O brasão da escola |
| `supabase/schema.sql` | Cria as tabelas, a segurança e as funções no Supabase |

## Passo 1 – Criar o banco no Supabase (uns 10 minutos)

1. Crie uma conta em https://supabase.com e clique em **New project**. Escolha a região **South America (São Paulo)** e anote a senha do banco.
2. No menu da esquerda, abra o **SQL Editor**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**. Isso cria as tabelas, as regras de segurança e o tempo real.
3. Vá em **Authentication** e, nas configurações de login, **desligue** a opção que permite novos usuários se cadastrarem sozinhos ("Allow new users to sign up"). Assim só entra quem a escola cadastrar.
4. Em **Authentication › Users**, clique em **Add user** para cada professor (você, seu tio e os professores), com o e-mail e uma senha. Marque a opção para confirmar o e-mail automaticamente.
5. Em **Project Settings › API** (ou **Data API / API Keys**), copie a **Project URL** e a chave **anon public**. Cole as duas no arquivo `config.js`.

> A chave "anon public" pode ficar no site. Quem protege os dados é o login: sem entrar com e-mail e senha, ninguém lê nem altera nada (regras no `schema.sql`). **Nunca** coloque a chave `service_role` no site.

## Passo 2 – Colocar no ar na Vercel (uns 5 minutos)

Jeito mais fácil, pelo GitHub:
1. Crie um repositório no GitHub e envie esta pasta (com o `config.js` já preenchido).
2. Em https://vercel.com, clique em **Add New › Project**, escolha o repositório e clique em **Deploy**. Não precisa configurar nada: em "Framework Preset" deixe **Other**.
3. A Vercel dá um endereço tipo `diario-escola.vercel.app`. Se quiserem, dá para ligar um domínio próprio depois em **Settings › Domains**.

Sem GitHub: instale a CLI (`npm i -g vercel`), entre na pasta e rode `vercel --prod`.

Toda vez que você mudar um arquivo no GitHub, a Vercel atualiza o site sozinha.

## Como usar

1. Entre com o e-mail e a senha.
2. Em **Cadastros**: crie as turmas (manhã ou tarde), as disciplinas e os alunos. Em **Regras da média** ajuste a média para aprovação, a frequência mínima e os pesos.
3. Em **Notas**: escolha turma, disciplina e bimestre, adicione as avaliações e digite as notas. Salva quando sai do campo (Enter pula para o próximo aluno).
4. Em **Frequência**: registre a aula e toque em **F** para marcar falta.
5. Em **Boletim**: veja as médias de todas as disciplinas de um aluno e copie o boletim.

Quando um professor altera algo, a tela dos outros atualiza sozinha.

### Como a média é calculada
Média do bimestre = (média das diárias × peso + média das parciais × peso + prova bimestral × peso) ÷ soma dos pesos. Um tipo sem nota ainda fica de fora. A média final é a média dos bimestres lançados. Situação: **Aprovado** se a média final for maior ou igual à média mínima, **Recuperação** se for menor, e **Reprovado por falta** se a frequência ficar abaixo da mínima (só depois dos 4 bimestres).

## Cuidados

- **Excluir uma turma apaga também os alunos, notas e faltas dela.** Excluir uma disciplina apaga as notas e faltas dela.
- Senha esquecida: troque em Supabase › Authentication › Users.
- Backup: no plano gratuito, o Supabase pausa o projeto depois de 7 dias **sem nenhum acesso** (é só reativar no painel). Para guardar uma cópia, use **Table Editor › Export to CSV** de vez em quando.
- Todo professor logado pode alterar tudo. Se um dia quiserem que cada professor só mexa nas suas disciplinas, dá para apertar as regras no `schema.sql`.
