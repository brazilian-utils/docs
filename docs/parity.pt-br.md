# Matriz de paridade

[English](parity.md) · Gerado por `docs parity` a partir do último `check --tests`. Não edite: o workflow Conformance reescreve este arquivo.

Medido em **2027-01-01**, no branch padrão de cada biblioteca, no commit da tabela. Uma nova execução reescreve esta página quando um resultado ou o commit de uma biblioteca muda, e pelo menos a cada 30 dias.

## Resumo

| Biblioteca | ✅ Conforme | ❔ Sem verificação | ❌ Falha casos | ⚠️ Outra assinatura | ⬜ Falta | ➖ Dispensada | Casos: passam / falham / não rodaram | Commit | Data do commit |
|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| JavaScript | 178 | 2 | 0 | 0 | 0 | 2 | 5992 / 0 / 0 | [`0cb5dfc`](https://github.com/brazilian-utils/javascript/commit/0cb5dfc7ee8f0be8670ea2be6dd3777a6e2f3dab) | 2026-12-30 |
| Python | 9 | 0 | 30 | 8 | 135 | 0 | 598 / 522 / 398 | [`b5714a9`](https://github.com/brazilian-utils/python/commit/b5714a9cb40e01ef490579ff9bff26b8ed36aba8) | 2026-10-29 |
| Go | 46 | 2 | 90 | 0 | 44 | 0 | 3205 / 1108 / 558 | [`0b6d06a`](https://github.com/brazilian-utils/go/commit/0b6d06a8ce872578e1aa1586486076d436d0b28a) | 2026-12-23 |
| Ruby | 24 | 1 | 110 | 3 | 44 | 0 | 3113 / 1238 / 203 | [`fa705df`](https://github.com/brazilian-utils/ruby/commit/fa705df70ab231583fcb82f735cf6234935c98ee) | 2026-09-30 |
| Rust | 52 | 2 | 81 | 2 | 45 | 0 | 2823 / 923 / 991 | [`cbb7dfb`](https://github.com/brazilian-utils/rust/commit/cbb7dfb49beaa73e6534458c725561b8802de4de) | 2026-09-29 |
| .NET | 37 | 2 | 96 | 1 | 46 | 0 | 2878 / 987 / 862 | [`4f27bed`](https://github.com/brazilian-utils/dotnet/commit/4f27bed812fdf9c749ef341f2a6ee212762279f6) | 2026-09-29 |
| Erlang | 6 | 0 | 23 | 0 | 153 | 0 | 380 / 390 / 319 | [`48dd38d`](https://github.com/brazilian-utils/erlang/commit/48dd38dfb27d7576a425fcf79a0b02efff0b05eb) | 2026-07-04 |

Cada linha soma as 182 funções do contrato.

- ✅ conforme: todos os casos compartilhados que puderam rodar passam
- ❔ existe, sem verificação: nenhum caso compartilhado pôde rodar (o validador não consegue fazer a chamada, a função não tem casos ou chama um serviço remoto)
- ❌ existe, mas falha casos compartilhados (o número diz quantos)
- ⚠️ existe, mas a assinatura não bate com o contrato
- ⬜ falta
- ➖ dispensada de propósito: a biblioteca declara o motivo

## Documentos pessoais

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`cpf.format`](https://brazilian-utils.com.br/pt-br/utils/cpf/) | ✅ | ❌ 30 | ✅ | ❌ 30 | ❌ 15 | ❌ 4 | ❌ 30 |
| [`cpf.generate`](https://brazilian-utils.com.br/pt-br/utils/cpf/) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| [`cpf.getInfo`](https://brazilian-utils.com.br/pt-br/utils/cpf/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cpf.isValid`](https://brazilian-utils.com.br/pt-br/utils/cpf/) | ✅ | ❌ 6 | ❌ 3 | ❌ 6 | ❌ 6 | ❌ 3 | ❌ 6 |
| [`cpf.parse`](https://brazilian-utils.com.br/pt-br/utils/cpf/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |
| [`cnh.format`](https://brazilian-utils.com.br/pt-br/utils/cnh/) | ✅ | ⬜ | ✅ | ❌ 11 | ✅ | ❌ 1 | ⬜ |
| [`cnh.generate`](https://brazilian-utils.com.br/pt-br/utils/cnh/) | ✅ | ⬜ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`cnh.isValid`](https://brazilian-utils.com.br/pt-br/utils/cnh/) | ✅ | ❌ 6 | ❌ 3 | ❌ 3 | ❌ 3 | ❌ 4 | ❌ 5 |
| [`cnh.parse`](https://brazilian-utils.com.br/pt-br/utils/cnh/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ❌ 1 | ⬜ |
| [`voterId.format`](https://brazilian-utils.com.br/pt-br/utils/voter-id/) | ✅ | ❌ 25 | ❌ 20 | ❌ 27 | ❌ 22 | ❌ 24 | ❌ 27 |
| [`voterId.generate`](https://brazilian-utils.com.br/pt-br/utils/voter-id/) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| [`voterId.getInfo`](https://brazilian-utils.com.br/pt-br/utils/voter-id/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`voterId.isValid`](https://brazilian-utils.com.br/pt-br/utils/voter-id/) | ✅ | ❌ 19 | ❌ 18 | ❌ 19 | ❌ 19 | ❌ 19 | ❌ 19 |
| [`voterId.parse`](https://brazilian-utils.com.br/pt-br/utils/voter-id/) | ✅ | ⬜ | ❌ 3 | ❌ 4 | ❌ 3 | ❌ 4 | ⬜ |
| [`pis.format`](https://brazilian-utils.com.br/pt-br/utils/pis/) | ✅ | ❌ 56 | ❌ 31 | ❌ 57 | ❌ 33 | ❌ 33 | ❌ 56 |
| [`pis.generate`](https://brazilian-utils.com.br/pt-br/utils/pis/) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| [`pis.isValid`](https://brazilian-utils.com.br/pt-br/utils/pis/) | ✅ | ❌ 7 | ❌ 6 | ❌ 6 | ❌ 6 | ❌ 6 | ❌ 7 |
| [`pis.parse`](https://brazilian-utils.com.br/pt-br/utils/pis/) | ✅ | ⬜ | ✅ | ❌ 1 | ✅ | ✅ | ⬜ |
| [`passport.format`](https://brazilian-utils.com.br/pt-br/utils/passport/) | ✅ | ❌ 17 | ✅ | ✅ | ✅ | ✅ | ❌ 17 |
| [`passport.generate`](https://brazilian-utils.com.br/pt-br/utils/passport/) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| [`passport.isValid`](https://brazilian-utils.com.br/pt-br/utils/passport/) | ✅ | ❌ 5 | ✅ | ✅ | ❌ 2 | ✅ | ❌ 5 |
| [`passport.parse`](https://brazilian-utils.com.br/pt-br/utils/passport/) | ✅ | ⬜ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`cns.format`](https://brazilian-utils.com.br/pt-br/utils/cns/) | ✅ | ⬜ | ✅ | ❌ 5 | ✅ | ❌ 1 | ⬜ |
| [`cns.isValid`](https://brazilian-utils.com.br/pt-br/utils/cns/) | ✅ | ⬜ | ❌ 1 | ❌ 4 | ❌ 2 | ❌ 4 | ⬜ |
| [`cns.parse`](https://brazilian-utils.com.br/pt-br/utils/cns/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |
| [`certidao.format`](https://brazilian-utils.com.br/pt-br/utils/certidao/) | ✅ | ⬜ | ✅ | ❌ 5 | ✅ | ❌ 2 | ⬜ |
| [`certidao.getInfo`](https://brazilian-utils.com.br/pt-br/utils/certidao/) | ✅ | ⬜ | ❌ 4 | ❌ 11 | ❌ 4 | ❌ 4 | ⬜ |
| [`certidao.isValid`](https://brazilian-utils.com.br/pt-br/utils/certidao/) | ✅ | ⬜ | ❌ 4 | ❌ 7 | ❌ 4 | ⚠️ | ⬜ |
| [`certidao.parse`](https://brazilian-utils.com.br/pt-br/utils/certidao/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ❌ 1 | ⬜ |
| [`registroProfissional.isValid`](https://brazilian-utils.com.br/pt-br/utils/registro-profissional/) | ✅ | ⬜ | ❌ 25 | ❌ 22 | ❌ 26 | ❌ 25 | ⬜ |
| [`cid10.format`](https://brazilian-utils.com.br/pt-br/utils/cid10/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cid10.get`](https://brazilian-utils.com.br/pt-br/utils/cid10/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cid10.isValid`](https://brazilian-utils.com.br/pt-br/utils/cid10/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cid10.parse`](https://brazilian-utils.com.br/pt-br/utils/cid10/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |

## Empresas

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`cnpj.format`](https://brazilian-utils.com.br/pt-br/utils/cnpj/) | ✅ | ❌ 38 | ✅ | ❌ 38 | ❌ 20 | ❌ 7 | ❌ 38 |
| [`cnpj.generate`](https://brazilian-utils.com.br/pt-br/utils/cnpj/) | ✅ | ⚠️ | ✅ | ✅ | ✅ | ✅ | ❌ 5 |
| [`cnpj.getInfo`](https://brazilian-utils.com.br/pt-br/utils/cnpj/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cnpj.isValid`](https://brazilian-utils.com.br/pt-br/utils/cnpj/) | ✅ | ❌ 6 | ❌ 4 | ❌ 6 | ❌ 6 | ❌ 4 | ❌ 5 |
| [`cnpj.parse`](https://brazilian-utils.com.br/pt-br/utils/cnpj/) | ✅ | ⬜ | ✅ | ❌ 3 | ✅ | ✅ | ⬜ |
| [`ie.isValid`](https://brazilian-utils.com.br/pt-br/utils/ie/) | ✅ | ⬜ | ❌ 83 | ⚠️ | ❌ 83 | ❌ 83 | ⬜ |
| [`legalNature.format`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ✅ | ⬜ | ✅ | ❌ 7 | ✅ | ✅ | ⬜ |
| [`legalNature.generate`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ✅ | ⬜ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`legalNature.get`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ✅ | ⬜ | ❌ 7 | ❌ 6 | ❌ 7 | ❌ 7 | ⬜ |
| [`legalNature.getDescription`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ➖ | ✅ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`legalNature.isValid`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ✅ | ❌ 22 | ❌ 13 | ❌ 12 | ❌ 13 | ❌ 14 | ⬜ |
| [`legalNature.list`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ✅ | ❌ 1 | ❌ 1 | ❌ 1 | ❌ 1 | ❌ 1 | ⬜ |
| [`legalNature.listByCategory`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ✅ | ⬜ | ❌ 2 | ❌ 2 | ❌ 2 | ❌ 3 | ⬜ |
| [`legalNature.parse`](https://brazilian-utils.com.br/pt-br/utils/legal-nature/) | ✅ | ⬜ | ✅ | ❌ 1 | ✅ | ✅ | ⬜ |
| [`cnae.format`](https://brazilian-utils.com.br/pt-br/utils/cnae/) | ✅ | ⬜ | ❌ 3 | ❌ 7 | ✅ | ❌ 2 | ⬜ |
| [`cnae.get`](https://brazilian-utils.com.br/pt-br/utils/cnae/) | ✅ | ⬜ | ❌ 1 | ❌ 1 | ❌ 1 | ❌ 1 | ⬜ |
| [`cnae.isValid`](https://brazilian-utils.com.br/pt-br/utils/cnae/) | ✅ | ⬜ | ❌ 3 | ❌ 3 | ❌ 2 | ❌ 1 | ⬜ |
| [`cnae.parse`](https://brazilian-utils.com.br/pt-br/utils/cnae/) | ✅ | ⬜ | ❌ 2 | ❌ 2 | ✅ | ❌ 1 | ⬜ |
| [`cbo.format`](https://brazilian-utils.com.br/pt-br/utils/cbo/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cbo.get`](https://brazilian-utils.com.br/pt-br/utils/cbo/) | ✅ | ⬜ | ❌ 14 | ❌ 14 | ❌ 14 | ❌ 14 | ⬜ |
| [`cbo.isValid`](https://brazilian-utils.com.br/pt-br/utils/cbo/) | ✅ | ⬜ | ❌ 12 | ❌ 12 | ❌ 13 | ❌ 12 | ⬜ |
| [`cbo.parse`](https://brazilian-utils.com.br/pt-br/utils/cbo/) | ✅ | ⬜ | ❌ 2 | ❌ 2 | ✅ | ❌ 1 | ⬜ |
| [`caepf.format`](https://brazilian-utils.com.br/pt-br/utils/caepf/) | ✅ | ⬜ | ✅ | ❌ 7 | ✅ | ❌ 1 | ⬜ |
| [`caepf.isValid`](https://brazilian-utils.com.br/pt-br/utils/caepf/) | ✅ | ⬜ | ❌ 3 | ❌ 1 | ✅ | ❌ 3 | ⬜ |
| [`caepf.parse`](https://brazilian-utils.com.br/pt-br/utils/caepf/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |
| [`cno.format`](https://brazilian-utils.com.br/pt-br/utils/cno/) | ✅ | ⬜ | ✅ | ❌ 7 | ✅ | ❌ 1 | ⬜ |
| [`cno.isValid`](https://brazilian-utils.com.br/pt-br/utils/cno/) | ✅ | ⬜ | ❌ 1 | ❌ 2 | ❌ 1 | ❌ 2 | ⬜ |
| [`cno.parse`](https://brazilian-utils.com.br/pt-br/utils/cno/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |
| [`cei.format`](https://brazilian-utils.com.br/pt-br/utils/cei/) | ✅ | ⬜ | ✅ | ❌ 7 | ✅ | ❌ 1 | ⬜ |
| [`cei.isValid`](https://brazilian-utils.com.br/pt-br/utils/cei/) | ✅ | ⬜ | ❌ 1 | ❌ 3 | ❌ 1 | ❌ 4 | ⬜ |
| [`cei.parse`](https://brazilian-utils.com.br/pt-br/utils/cei/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |
| [`suframa.format`](https://brazilian-utils.com.br/pt-br/utils/suframa/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`suframa.generate`](https://brazilian-utils.com.br/pt-br/utils/suframa/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`suframa.isValid`](https://brazilian-utils.com.br/pt-br/utils/suframa/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`suframa.parse`](https://brazilian-utils.com.br/pt-br/utils/suframa/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |

## Documentos fiscais

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`nfeKey.format`](https://brazilian-utils.com.br/pt-br/utils/nfe-key/) | ✅ | ⬜ | ❌ 5 | ❌ 9 | ❌ 5 | ❌ 5 | ⬜ |
| [`nfeKey.getInfo`](https://brazilian-utils.com.br/pt-br/utils/nfe-key/) | ✅ | ⬜ | ❌ 15 | ❌ 15 | ❌ 15 | ❌ 15 | ⬜ |
| [`nfeKey.isValid`](https://brazilian-utils.com.br/pt-br/utils/nfe-key/) | ✅ | ⬜ | ❌ 17 | ❌ 14 | ❌ 18 | ❌ 17 | ⬜ |
| [`nfeKey.parse`](https://brazilian-utils.com.br/pt-br/utils/nfe-key/) | ✅ | ⬜ | ❌ 4 | ❌ 6 | ❌ 4 | ❌ 4 | ⬜ |
| [`cfop.format`](https://brazilian-utils.com.br/pt-br/utils/cfop/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cfop.get`](https://brazilian-utils.com.br/pt-br/utils/cfop/) | ✅ | ⬜ | ❌ 1 | ❌ 1 | ❌ 1 | ❌ 1 | ⬜ |
| [`cfop.isValid`](https://brazilian-utils.com.br/pt-br/utils/cfop/) | ✅ | ⬜ | ❌ 2 | ❌ 1 | ❌ 2 | ❌ 1 | ⬜ |
| [`cfop.parse`](https://brazilian-utils.com.br/pt-br/utils/cfop/) | ✅ | ⬜ | ❌ 2 | ❌ 2 | ✅ | ❌ 1 | ⬜ |
| [`ncm.format`](https://brazilian-utils.com.br/pt-br/utils/ncm/) | ✅ | ⬜ | ❌ 2 | ❌ 6 | ✅ | ❌ 2 | ⬜ |
| [`ncm.isValid`](https://brazilian-utils.com.br/pt-br/utils/ncm/) | ✅ | ⬜ | ❌ 1 | ❌ 1 | ❌ 2 | ❌ 1 | ⬜ |
| [`ncm.parse`](https://brazilian-utils.com.br/pt-br/utils/ncm/) | ✅ | ⬜ | ❌ 2 | ❌ 2 | ✅ | ❌ 1 | ⬜ |
| [`cst.isValid`](https://brazilian-utils.com.br/pt-br/utils/cst/) | ✅ | ⬜ | ❌ 34 | ❌ 32 | ❌ 29 | ❌ 30 | ⬜ |
| [`csosn.isValid`](https://brazilian-utils.com.br/pt-br/utils/csosn/) | ✅ | ⬜ | ❌ 1 | ✅ | ❌ 1 | ✅ | ⬜ |
| [`cest.format`](https://brazilian-utils.com.br/pt-br/utils/cest/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cest.get`](https://brazilian-utils.com.br/pt-br/utils/cest/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cest.isValid`](https://brazilian-utils.com.br/pt-br/utils/cest/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cest.parse`](https://brazilian-utils.com.br/pt-br/utils/cest/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`nfseKey.getInfo`](https://brazilian-utils.com.br/pt-br/utils/nfse-key/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`nfseKey.isValid`](https://brazilian-utils.com.br/pt-br/utils/nfse-key/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`nfseKey.parse`](https://brazilian-utils.com.br/pt-br/utils/nfse-key/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cstIbsCbs.get`](https://brazilian-utils.com.br/pt-br/utils/cst-ibs-cbs/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cstIbsCbs.isValid`](https://brazilian-utils.com.br/pt-br/utils/cst-ibs-cbs/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`classTrib.get`](https://brazilian-utils.com.br/pt-br/utils/class-trib/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`classTrib.isValid`](https://brazilian-utils.com.br/pt-br/utils/class-trib/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`nbs.format`](https://brazilian-utils.com.br/pt-br/utils/nbs/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`nbs.get`](https://brazilian-utils.com.br/pt-br/utils/nbs/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`nbs.isValid`](https://brazilian-utils.com.br/pt-br/utils/nbs/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`nbs.parse`](https://brazilian-utils.com.br/pt-br/utils/nbs/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`serviceItem.get`](https://brazilian-utils.com.br/pt-br/utils/service-item/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`serviceItem.isValid`](https://brazilian-utils.com.br/pt-br/utils/service-item/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |

## Produtos

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`gtin.getInfo`](https://brazilian-utils.com.br/pt-br/utils/gtin/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`gtin.isValid`](https://brazilian-utils.com.br/pt-br/utils/gtin/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`isbn.format`](https://brazilian-utils.com.br/pt-br/utils/isbn/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`isbn.getInfo`](https://brazilian-utils.com.br/pt-br/utils/isbn/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`isbn.isValid`](https://brazilian-utils.com.br/pt-br/utils/isbn/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`isbn.parse`](https://brazilian-utils.com.br/pt-br/utils/isbn/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |

## Financeiro

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`currency.convertToWords`](https://brazilian-utils.com.br/pt-br/utils/currency/) | ✅ | ❌ 34 | ❌ 7 | ❌ 3 | ❌ 8 | ❌ 5 | ⬜ |
| [`currency.format`](https://brazilian-utils.com.br/pt-br/utils/currency/) | ✅ | ❌ 42 | ❌ 20 | ❌ 21 | ✅ | ❌ 4 | ⬜ |
| [`currency.parse`](https://brazilian-utils.com.br/pt-br/utils/currency/) | ✅ | ⬜ | ❌ 6 | ❌ 4 | ❌ 5 | ❌ 11 | ⬜ |
| [`boleto.format`](https://brazilian-utils.com.br/pt-br/utils/boleto/) | ✅ | ⬜ | ❌ 5 | ❌ 7 | ❌ 1 | ❌ 6 | ⬜ |
| [`boleto.generate`](https://brazilian-utils.com.br/pt-br/utils/boleto/) | ✅ | ⬜ | ❌ 1 | ❌ 1 | ❌ 1 | ✅ | ⬜ |
| [`boleto.getInfo`](https://brazilian-utils.com.br/pt-br/utils/boleto/) | ✅ | ⬜ | ❌ 43 | ❌ 45 | ⬜ | ⬜ | ⬜ |
| [`boleto.isValid`](https://brazilian-utils.com.br/pt-br/utils/boleto/) | ✅ | ⬜ | ❌ 35 | ❌ 35 | ❌ 35 | ❌ 31 | ⬜ |
| [`boleto.parse`](https://brazilian-utils.com.br/pt-br/utils/boleto/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ❌ 1 | ⬜ |
| [`pixKey.getInfo`](https://brazilian-utils.com.br/pt-br/utils/pix-key/) | ✅ | ⬜ | ❌ 19 | ❌ 20 | ❌ 15 | ❌ 19 | ⬜ |
| [`pixKey.isValid`](https://brazilian-utils.com.br/pt-br/utils/pix-key/) | ✅ | ⬜ | ❌ 5 | ❌ 6 | ❌ 5 | ❌ 6 | ⬜ |
| [`pixPayload.generate`](https://brazilian-utils.com.br/pt-br/utils/pix-payload/) | ✅ | ⬜ | ❌ 19 | ❌ 21 | ❌ 9 | ⬜ | ⬜ |
| [`pixPayload.getInfo`](https://brazilian-utils.com.br/pt-br/utils/pix-payload/) | ✅ | ⬜ | ❌ 27 | ❌ 13 | ❌ 14 | ❌ 17 | ⬜ |
| [`pixPayload.isValid`](https://brazilian-utils.com.br/pt-br/utils/pix-payload/) | ✅ | ⬜ | ❌ 28 | ❌ 23 | ❌ 25 | ❌ 29 | ⬜ |
| [`bank.getByCode`](https://brazilian-utils.com.br/pt-br/utils/bank/) | ✅ | ⬜ | ❌ 6 | ❌ 5 | ❌ 5 | ❌ 6 | ⬜ |
| [`bank.getByIspb`](https://brazilian-utils.com.br/pt-br/utils/bank/) | ✅ | ⬜ | ❌ 6 | ❌ 4 | ❌ 4 | ❌ 6 | ⬜ |
| [`bank.list`](https://brazilian-utils.com.br/pt-br/utils/bank/) | ✅ | ⬜ | ❌ 1 | ❌ 1 | ❌ 1 | ❌ 1 | ⬜ |
| [`bankAccount.isValid`](https://brazilian-utils.com.br/pt-br/utils/bank-account/) | ✅ | ⬜ | ❌ 45 | ❌ 45 | ❌ 45 | ❌ 41 | ⬜ |
| [`iban.format`](https://brazilian-utils.com.br/pt-br/utils/iban/) | ✅ | ⬜ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`iban.getInfo`](https://brazilian-utils.com.br/pt-br/utils/iban/) | ✅ | ⬜ | ❌ 3 | ❌ 1 | ❌ 1 | ❌ 1 | ⬜ |
| [`iban.isValid`](https://brazilian-utils.com.br/pt-br/utils/iban/) | ✅ | ⬜ | ❌ 7 | ❌ 3 | ❌ 5 | ❌ 5 | ⬜ |
| [`iban.parse`](https://brazilian-utils.com.br/pt-br/utils/iban/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |
| [`creditCard.isValid`](https://brazilian-utils.com.br/pt-br/utils/credit-card/) | ✅ | ⬜ | ❌ 2 | ❌ 3 | ❌ 2 | ❌ 4 | ⬜ |

## Endereço

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`cep.format`](https://brazilian-utils.com.br/pt-br/utils/cep/) | ✅ | ❌ 15 | ❌ 9 | ❌ 15 | ❌ 12 | ❌ 2 | ❌ 15 |
| [`cep.generate`](https://brazilian-utils.com.br/pt-br/utils/cep/) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| [`cep.getAddressInfo`](https://brazilian-utils.com.br/pt-br/utils/cep/) | ❔ | ⚠️ | ❔ | ❔ | ❔ | ❔ | ⬜ |
| [`cep.getInfoByAddress`](https://brazilian-utils.com.br/pt-br/utils/cep/) | ❔ | ⚠️ | ❔ | ⚠️ | ❔ | ❔ | ⬜ |
| [`cep.getState`](https://brazilian-utils.com.br/pt-br/utils/cep/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`cep.isValid`](https://brazilian-utils.com.br/pt-br/utils/cep/) | ✅ | ❌ 11 | ❌ 10 | ❌ 11 | ❌ 10 | ❌ 1 | ❌ 11 |
| [`cep.parse`](https://brazilian-utils.com.br/pt-br/utils/cep/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |
| [`state.getByIbgeCode`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ⚠️ | ❌ 31 | ❌ 1 | ⚠️ | ❌ 31 | ⬜ |
| [`state.getCapital`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`state.getCodeByName`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ❌ 1 | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`state.getNameByCode`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`state.getRegions`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`state.getTimezone`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ⬜ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`state.list`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ⬜ | ❌ 1 | ✅ | ❌ 1 | ❌ 1 | ⬜ |
| [`state.listByRegion`](https://brazilian-utils.com.br/pt-br/utils/state/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`municipality.getByCode`](https://brazilian-utils.com.br/pt-br/utils/municipality/) | ✅ | ⚠️ | ❌ 1 | ❌ 3 | ❌ 1 | ❌ 1 | ⬜ |
| [`municipality.getCodeByName`](https://brazilian-utils.com.br/pt-br/utils/municipality/) | ✅ | ⚠️ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`municipality.list`](https://brazilian-utils.com.br/pt-br/utils/municipality/) | ✅ | ⬜ | ❌ 4 | ❌ 4 | ❌ 4 | ❌ 4 | ⬜ |
| [`municipality.listByAreaCode`](https://brazilian-utils.com.br/pt-br/utils/municipality/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |

## Telefone e e-mail

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`phone.format`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ✅ | ❌ 16 | ❌ 65 | ❌ 100 | ❌ 2 | ❌ 2 | ❌ 16 |
| [`phone.generate`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ✅ | ❌ 1 | ❌ 4 | ❌ 2 | ❌ 3 | ❌ 1 | ❌ 3 |
| [`phone.isValid`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ✅ | ⚠️ | ❌ 7 | ❌ 24 | ❌ 4 | ❌ 9 | ❌ 54 |
| [`phone.isValidLandline`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ✅ | ⬜ | ❌ 1 | ❌ 5 | ❌ 2 | ❌ 4 | ⬜ |
| [`phone.isValidMobile`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ✅ | ⬜ | ❌ 8 | ❌ 11 | ❌ 6 | ❌ 3 | ⬜ |
| [`phone.isValidService`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ✅ | ⬜ | ❌ 4 | ❌ 10 | ❌ 12 | ❌ 10 | ⬜ |
| [`phone.parse`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ✅ | ⬜ | ❌ 4 | ❌ 5 | ❌ 4 | ❌ 4 | ⬜ |
| [`phone.removeInternationalDialingCode`](https://brazilian-utils.com.br/pt-br/utils/phone/) | ➖ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| [`areaCode.getByMunicipalityCode`](https://brazilian-utils.com.br/pt-br/utils/area-code/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`areaCode.getInfo`](https://brazilian-utils.com.br/pt-br/utils/area-code/) | ✅ | ⬜ | ❌ 3 | ❌ 2 | ⚠️ | ❌ 2 | ⬜ |
| [`areaCode.listByState`](https://brazilian-utils.com.br/pt-br/utils/area-code/) | ✅ | ⬜ | ✅ | ✅ | ❌ 1 | ✅ | ⬜ |
| [`email.isValid`](https://brazilian-utils.com.br/pt-br/utils/email/) | ✅ | ❌ 13 | ❌ 13 | ❌ 7 | ❌ 11 | ❌ 7 | ⬜ |

## Veículos

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`licensePlate.convertToMercosul`](https://brazilian-utils.com.br/pt-br/utils/license-plate/) | ✅ | ❌ 9 | ✅ | ✅ | ✅ | ✅ | ❌ 9 |
| [`licensePlate.format`](https://brazilian-utils.com.br/pt-br/utils/license-plate/) | ✅ | ❌ 17 | ❌ 8 | ❌ 15 | ❌ 17 | ❌ 17 | ❌ 17 |
| [`licensePlate.generate`](https://brazilian-utils.com.br/pt-br/utils/license-plate/) | ✅ | ❌ 4 | ❌ 3 | ❌ 4 | ❌ 3 | ❌ 4 | ❌ 4 |
| [`licensePlate.getFormat`](https://brazilian-utils.com.br/pt-br/utils/license-plate/) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ 11 |
| [`licensePlate.isValid`](https://brazilian-utils.com.br/pt-br/utils/license-plate/) | ✅ | ❌ 10 | ❌ 5 | ❌ 9 | ❌ 7 | ❌ 5 | ❌ 23 |
| [`licensePlate.parse`](https://brazilian-utils.com.br/pt-br/utils/license-plate/) | ✅ | ⬜ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`renavam.generate`](https://brazilian-utils.com.br/pt-br/utils/renavam/) | ✅ | ⬜ | ✅ | ✅ | ✅ | ✅ | ⬜ |
| [`renavam.isValid`](https://brazilian-utils.com.br/pt-br/utils/renavam/) | ✅ | ❌ 7 | ❌ 5 | ❌ 7 | ❌ 5 | ❌ 5 | ❌ 7 |
| [`vin.isValid`](https://brazilian-utils.com.br/pt-br/utils/vin/) | ✅ | ⬜ | ❌ 4 | ❌ 3 | ❌ 4 | ❌ 4 | ⬜ |

## Judiciário

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`legalProcess.format`](https://brazilian-utils.com.br/pt-br/utils/legal-process/) | ✅ | ❌ 27 | ❌ 22 | ❌ 27 | ❌ 24 | ❌ 24 | ⬜ |
| [`legalProcess.generate`](https://brazilian-utils.com.br/pt-br/utils/legal-process/) | ✅ | ❌ 2 | ❌ 3 | ❌ 2 | ❌ 2 | ❌ 2 | ⬜ |
| [`legalProcess.getInfo`](https://brazilian-utils.com.br/pt-br/utils/legal-process/) | ✅ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| [`legalProcess.isValid`](https://brazilian-utils.com.br/pt-br/utils/legal-process/) | ✅ | ❌ 28 | ❌ 25 | ❌ 25 | ❌ 25 | ❌ 25 | ⬜ |
| [`legalProcess.parse`](https://brazilian-utils.com.br/pt-br/utils/legal-process/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |

## Texto e datas

| Função | JavaScript | Python | Go | Ruby | Rust | .NET | Erlang |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| [`date.addBusinessDays`](https://brazilian-utils.com.br/pt-br/utils/date/) | ✅ | ⬜ | ❌ 3 | ❌ 9 | ❌ 3 | ❌ 5 | ⬜ |
| [`date.convertToWords`](https://brazilian-utils.com.br/pt-br/utils/date/) | ✅ | ❌ 38 | ❌ 2 | ❌ 4 | ✅ | ❌ 1 | ⬜ |
| [`date.differenceInBusinessDays`](https://brazilian-utils.com.br/pt-br/utils/date/) | ✅ | ⬜ | ❌ 6 | ❌ 10 | ❌ 6 | ❌ 9 | ⬜ |
| [`date.getHolidays`](https://brazilian-utils.com.br/pt-br/utils/date/) | ✅ | ⬜ | ❌ 45 | ⚠️ | ❌ 45 | ❌ 45 | ⬜ |
| [`date.isBusinessDay`](https://brazilian-utils.com.br/pt-br/utils/date/) | ✅ | ⬜ | ❌ 7 | ❌ 10 | ❌ 6 | ❌ 8 | ⬜ |
| [`date.isHoliday`](https://brazilian-utils.com.br/pt-br/utils/date/) | ✅ | ⚠️ | ❌ 90 | ❌ 92 | ❌ 68 | ❌ 89 | ⬜ |
| [`date.subBusinessDays`](https://brazilian-utils.com.br/pt-br/utils/date/) | ✅ | ⬜ | ❌ 3 | ❌ 8 | ❌ 3 | ❌ 6 | ⬜ |
| [`number.convertToWords`](https://brazilian-utils.com.br/pt-br/utils/number/) | ✅ | ⬜ | ❌ 3 | ❌ 3 | ✅ | ❌ 2 | ⬜ |
| [`text.capitalize`](https://brazilian-utils.com.br/pt-br/utils/text/) | ✅ | ⬜ | ❌ 68 | ❌ 74 | ❌ 65 | ❌ 84 | ⬜ |
| [`text.removeAccents`](https://brazilian-utils.com.br/pt-br/utils/text/) | ✅ | ⬜ | ✅ | ❌ 2 | ✅ | ✅ | ⬜ |

## Dispensadas de propósito

- **JavaScript** `legalNature.getDescription`: getLegalNature(code)?.description gives the same text
- **JavaScript** `phone.removeInternationalDialingCode`: parsePhone removes a leading +55, 0055 or 55 when a 10- or 11-digit national number is left

## Diferenças conhecidas

Casos em que uma biblioteca falha e o motivo, como a configuração dela declara (em inglês). Contam como falha na tabela.

- **Python** `cnpj.isValid#["00000000000000"]`: regression in brazilian-utils/python#754 (b5714a9): the all-zero CNPJ passes the check digits and is accepted again. Remove this entry when the library rejects it.
- **Python** `phone.isValid#["11987654321",{"accept":"service"}]`: on purpose: in version 2 the second parameter is already a text, `is_valid_phone(x, "mobile")`, documented and in use. Ignoring it, as JavaScript does, would accept phones the caller did not ask for.
- **Python** `phone.isValid#["08001234567",{"accept":"service"}]`: on purpose: in version 2 the second parameter is already a text, `is_valid_phone(x, "mobile")`, documented and in use. Ignoring it, as JavaScript does, would accept phones the caller did not ask for.
- **Python** `phone.isValid#["1130000000",{"accept":"mobile"}]`: on purpose: in version 2 the second parameter is already a text, `is_valid_phone(x, "mobile")`, documented and in use. Ignoring it, as JavaScript does, would accept phones the caller did not ask for.
- **Rust** `date.isHoliday#[]`: without a date, Rust checks today (`chrono::Local::now()`, as its docs say), and the contract says false. So it fails on a holiday and passes by chance on any other day. Remove this entry when the library returns false.
- **Rust** `date.isHoliday#null-options`: without a date, Rust checks today (`chrono::Local::now()`, as its docs say), and the contract says false. So it fails on a holiday and passes by chance on any other day. Remove this entry when the library returns false.
