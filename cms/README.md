# Gestão do site BWV

Abrir /admin, pesquisar uma página e clicar num elemento. Guardar publica o conteúdo na próxima leitura pública. A edição conserva o modelo. A navegação e o rodapé são editados por página. Os atalhos gerem listas partilhadas. As imagens carregadas são públicas mesmo em rascunhos.

O histórico guarda até 30 versões anteriores por página ou lista. Repor abre a versão para revisão. Guardar confirma a reposição. Se duas pessoas editarem a mesma versão, a segunda tem de copiar as alterações e reabrir a página.

## Ativação

1. Num projeto Supabase dedicado, aplicar cms/schema.sql como proprietário. Manter bwv fora dos schemas expostos pela API. Desativar a inscrição pública, ativar TOTP e configurar limites de autenticação. Confirmar a política de cópias de segurança e testar o restauro.
2. Criar uma conta individual por utilizador no Supabase Auth com credenciais exclusivas entregues por canal seguro. Verificar a identidade e o UUID antes de atribuir a função no SQL Editor. Reservar admin para quem controla a visibilidade de News & Reports. Usar editor para os restantes.
3. Na Vercel, a produção usa o URL e chave publicável de cms/project.cjs. Para outros ambientes definir BWV_SUPABASE_URL e BWV_SUPABASE_PUBLISHABLE_KEY de um projeto de testes e recompilar. Sem configuração, a edição fica bloqueada fora de produção.
4. No primeiro acesso associar a aplicação autenticadora e confirmar o código. Testar sessão anónima, editor, administrador, recuperação de versão, publicação e carregamento de imagem no ambiente de destino. Revogar a associação antes de recuperar um fator perdido e confirmar a identidade fora da aplicação.
5. Validar o formulário de contacto, links provisórios, conteúdos legais, destaques e testemunhos antes de abrir ao público. A Factorial gere vagas e o YouTube gere a playlist.

~~~sql
-- Substituir pelo UUID confirmado. Executar só a instrução pretendida.
insert into bwv.members(user_id,role) values ('<UUID>', 'editor');
update bwv.members set enabled=false where user_id='<UUID>';
~~~

## Manutenção

Executar npm run build e node --test tests/*.test.mjs. Os campos são identificados pelo texto original, tipo e ocorrência. Antes de alterar o modelo, verificar a correspondência dos campos já gravados e migrar chaves se necessário. Rever as assinaturas CSP de app/admin/route.js quando os scripts inline das páginas mudarem. Os exemplos de /review são independentes da edição.
