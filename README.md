# ClínicaPsi - Sistema interno

Sistema HTML para gestão interna de clínica de psicologia, com API local e banco de dados externo em arquivo SQLite.

## Como iniciar

No PowerShell, dentro desta pasta:

```powershell
.\start.ps1
```

Depois abra:

```text
http://127.0.0.1:8080
```

Se preferir executar manualmente:

```powershell
python server.py
```

Caso o Python local não esteja disponível, use o Python empacotado do Codex informado no ambiente.

## Usuários iniciais

| Perfil | Usuário | Senha |
| --- | --- | --- |
| Administrador | admin | admin123 |
| Recepção | recepcao | recepcao123 |
| Psicólogo | psicologo | psi123 |
| Financeiro | financeiro | fin123 |

Troque as senhas antes de uso real.

## Banco de dados e anexos

- Banco padrão: `database/clinica_psicologia.sqlite`
- Anexos: `uploads/`
- Para colocar o banco em outro local, defina a variável `CLINIC_DB_PATH`.

Exemplo:

```powershell
$env:CLINIC_DB_PATH="D:\Clinica\banco\clinica.sqlite"
.\start.ps1
```

## Módulos

- Login interno por perfil
- Cadastro completo de pacientes
- Busca de endereço por CEP via ViaCEP
- Profissionais
- Agenda diária, semanal e mensal
- Anamnese psicológica
- Prontuário e evolução de sessões
- Financeiro e pagamentos
- Contratos editáveis com impressão A4
- Ficha cadastral/anamnese para impressão e preenchimento
- Anexos e documentos assinados
- Relatórios internos
- Histórico de ações

## Observações de segurança

Esta é uma primeira versão funcional para rede/local interno. Para produção em clínica, recomenda-se configurar HTTPS, backup automático, política formal de senhas, controle de acesso revisado, retenção de prontuário conforme normas aplicáveis e armazenamento seguro dos anexos.
