# Como ativar a criação de acessos pelo site (uma vez só)

1. Abra https://supabase.com/dashboard e entre no projeto **Ferramentas da Ala**.
2. No menu da esquerda, clique em **Edge Functions**.
3. Clique em **Deploy a new function** e escolha **Via Editor**.
4. Em nome da função, escreva exatamente: `criar-acesso`
5. Apague o texto de exemplo e cole todo o conteúdo do arquivo `supabase/functions/criar-acesso/index.ts`
   (https://raw.githubusercontent.com/edcommarela/ferramentas-da-ala/main/supabase/functions/criar-acesso/index.ts).
6. Clique em **Deploy function** e espere aparecer "Deployed".
7. No site, entre como Bispado, abra **Acessos** e use **Novo acesso**.

Não precisa digitar nenhuma chave: o Supabase já entrega as chaves do projeto para a função.

## Atualizar a função já criada (troca obrigatória da senha no primeiro acesso)
1. Supabase > Edge Functions > `criar-acesso` > aba **Code**.
2. Procure a linha `email, password: senha, email_confirm: true, user_metadata: { nome },`
3. Troque `user_metadata: { nome },` por `user_metadata: { nome, trocar_senha: true },`
4. Clique em **Deploy updates**.

## Atualização: excluir acesso pelo site
Para o botão **Excluir** em Acessos funcionar, substitua TODO o código da função `criar-acesso`:
1. Edge Functions > `criar-acesso` > **Code**.
2. Clique dentro do editor, Ctrl+A (seleciona tudo) e cole o conteúdo de `supabase/functions/criar-acesso/index.ts`.
3. Clique em **Deploy updates**.
