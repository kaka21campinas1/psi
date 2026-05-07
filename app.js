(() => {
  const state = {
    token: localStorage.getItem("clinic_token") || "",
    user: null,
    view: "dashboard",
    pacientes: [],
    profissionais: [],
    agendamentos: [],
    pagamentos: [],
    selectedPatientId: null,
    selectedPatientTab: "dados",
    agendaMode: "dia",
    agendaDate: new Date().toISOString().slice(0, 10),
    agendaProfessional: "",
    editingContractId: null,
    config: {},
    loginUsers: [],
  };

  const yesNo = ["Sim", "Não"];
  const statusPaciente = ["Ativo", "Inativo", "Em avaliação inicial", "Em acompanhamento", "Alta", "Abandono", "Encaminhado", "Suspenso"];
  const formasPagamento = ["Pix", "Dinheiro", "Cartão de débito", "Cartão de crédito", "Transferência", "Convênio", "Cortesia"];
  const statusAgenda = ["Agendado", "Confirmado", "Atendido", "Faltou", "Cancelado", "Remarcado", "Bloqueado"];
  const statusFinanceiro = ["Pago", "Pendente", "Atrasado", "Cortesia", "Cancelado"];
  const modalidade = ["Presencial", "Online", "Híbrido"];
  const tipoAtendimento = ["Infantil", "Adolescente", "Adulto", "Casal", "Família", "Orientação parental", "Avaliação psicológica", "Psicoterapia"];
  const escala = ["Nenhum", "Leve", "Moderado", "Intenso", "Muito intenso"];
  const userProfiles = ["Administrador", "Coordenação", "Administrativo", "Psicólogo", "Financeiro", "Recepção"];

  const patientGroups = [
    {
      title: "Dados pessoais",
      fields: [
        field("nome_completo", "Nome completo", "text", { required: true, span: 2 }),
        field("nome_social", "Nome social"),
        field("cpf", "CPF"),
        field("rg", "RG"),
        field("data_nascimento", "Data de nascimento", "date", { required: true }),
        field("idade", "Idade", "number"),
        field("sexo", "Sexo", "select", { options: ["Feminino", "Masculino", "Intersexo", "Prefere não informar"] }),
        field("genero", "Gênero"),
        field("estado_civil", "Estado civil", "select", { options: ["Solteiro(a)", "Casado(a)", "União estável", "Divorciado(a)", "Viúvo(a)"] }),
        field("profissao", "Profissão"),
        field("escolaridade", "Escolaridade"),
        field("nacionalidade", "Nacionalidade"),
        field("naturalidade", "Naturalidade"),
      ],
    },
    {
      title: "Contato e endereço",
      fields: [
        field("telefone_principal", "Telefone principal", "tel"),
        field("whatsapp", "WhatsApp", "tel"),
        field("telefone_secundario", "Telefone secundário", "tel"),
        field("email", "E-mail", "email"),
        field("cep", "CEP", "text", { cep: true }),
        field("endereco_completo", "Endereço", "text", { span: 2 }),
        field("numero", "Número"),
        field("complemento", "Complemento"),
        field("bairro", "Bairro"),
        field("cidade", "Cidade"),
        field("estado", "Estado"),
      ],
    },
    {
      title: "Responsável legal",
      fields: [
        field("responsavel_nome", "Nome do responsável", "text", { span: 2 }),
        field("responsavel_parentesco", "Grau de parentesco"),
        field("responsavel_cpf", "CPF do responsável"),
        field("responsavel_rg", "RG do responsável"),
        field("responsavel_telefone", "Telefone do responsável", "tel"),
        field("responsavel_email", "E-mail do responsável", "email"),
        field("responsavel_endereco", "Endereço do responsável", "textarea", { span: 2 }),
        field("autorizacao_atendimento", "Autorização para atendimento", "select", { options: yesNo }),
      ],
    },
    {
      title: "Contato de emergência",
      fields: [
        field("emergencia_nome", "Nome"),
        field("emergencia_parentesco", "Grau de parentesco"),
        field("emergencia_telefone", "Telefone", "tel"),
        field("emergencia_whatsapp", "WhatsApp", "tel"),
        field("emergencia_observacoes", "Observações", "textarea", { span: 3 }),
      ],
    },
    {
      title: "Dados administrativos",
      fields: [
        field("codigo_interno", "Código interno do paciente"),
        field("data_cadastro", "Data do cadastro", "date"),
        field("paciente_ativo", "Paciente ativo", "select", { options: yesNo }),
        field("status_paciente", "Status do paciente", "select", { options: statusPaciente, required: true }),
        field("profissional_responsavel", "Profissional responsável", "professional", { required: true }),
        field("unidade_clinica", "Unidade da clínica"),
        field("origem_paciente", "Origem do paciente"),
        field("indicacao", "Indicação"),
        field("convenio", "Convênio", "select", { options: yesNo }),
        field("nome_convenio", "Nome do convênio"),
        field("numero_carteirinha", "Número da carteirinha"),
        field("observacoes_administrativas", "Observações administrativas", "textarea", { span: 3 }),
      ],
    },
    {
      title: "Dados financeiros do paciente",
      fields: [
        field("valor_padrao_sessao", "Valor padrão da sessão", "number"),
        field("forma_pagamento_preferencial", "Forma preferencial", "select", { options: formasPagamento }),
        field("dia_habitual_pagamento", "Dia habitual de pagamento", "number"),
        field("responsavel_pagamento", "Responsável pelo pagamento"),
        field("cpf_cnpj_recibo", "CPF/CNPJ para recibo"),
        field("email_recibo", "E-mail para envio de recibo", "email"),
        field("observacoes_financeiras", "Observações financeiras", "textarea", { span: 3 }),
      ],
    },
  ];

  const anamneseGroups = [
    {
      title: "1. Identificação da anamnese",
      fields: [
        field("data_anamnese", "Data da anamnese", "date", { required: true }),
        field("profissional_id", "Profissional responsável", "professional", { required: true }),
        field("crp", "CRP"),
        field("tipo_atendimento", "Tipo de atendimento", "select", { options: tipoAtendimento }),
        field("modalidade", "Modalidade", "select", { options: modalidade }),
      ],
    },
    {
      title: "2. Queixa principal",
      fields: [
        field("motivo_procura", "O que trouxe você para o atendimento psicológico neste momento?", "textarea", { required: true, span: 3 }),
        field("queixa_principal", "Queixa principal relatada pelo paciente", "textarea", { required: true, span: 3 }),
        field("desde_quando_ocorre", "Desde quando ocorre"),
        field("frequencia", "Frequência"),
        field("intensidade", "Intensidade", "select", { options: escala }),
        field("situacoes_piora", "Situações em que piora", "textarea", { span: 3 }),
        field("situacoes_melhora", "Situações em que melhora", "textarea", { span: 3 }),
        field("impacto_pessoal", "Impacto na vida pessoal", "textarea"),
        field("impacto_familiar", "Impacto na vida familiar", "textarea"),
        field("impacto_profissional_escolar", "Impacto na vida profissional/escolar", "textarea"),
        field("expectativas_atendimento", "Expectativas com o atendimento", "textarea", { span: 3 }),
      ],
    },
    {
      title: "3. Histórico do problema atual",
      fields: [
        field("primeiros_sinais", "Quando percebeu os primeiros sinais", "textarea"),
        field("evento_desencadeante", "Houve algum evento desencadeante", "textarea"),
        field("procurou_ajuda_antes", "Já procurou ajuda antes", "select", { options: yesNo }),
        field("fez_psicoterapia", "Já fez psicoterapia anteriormente", "select", { options: yesNo }),
        field("tempo_psicoterapia", "Por quanto tempo"),
        field("abordagem_anterior", "Com qual abordagem, se souber"),
        field("teve_melhora", "Teve melhora", "select", { options: yesNo }),
        field("por_que_interrompeu", "Por que interrompeu", "textarea"),
        field("realizou_avaliacao", "Já realizou avaliação psicológica", "select", { options: yesNo }),
        field("diagnostico_previo", "Já recebeu diagnóstico psicológico/psiquiátrico", "textarea", { span: 3 }),
      ],
    },
    {
      title: "4. Histórico de saúde mental",
      fields: [
        field("diagnostico_psiquiatrico", "Já teve diagnóstico psiquiátrico", "select", { options: yesNo }),
        field("qual_diagnostico", "Qual diagnóstico"),
        field("acompanhamento_psiquiatrico", "Faz acompanhamento psiquiátrico atualmente", "select", { options: yesNo }),
        field("nome_psiquiatra", "Nome do psiquiatra"),
        field("usa_medicacao_psiquiatrica", "Usa medicação psiquiátrica", "select", { options: yesNo }),
        field("nome_medicacao", "Nome da medicação"),
        field("dosagem", "Dosagem"),
        field("tempo_uso", "Tempo de uso"),
        field("internacao_psiquiatrica", "Teve internação psiquiátrica", "select", { options: yesNo }),
        field("crise_ansiedade", "Histórico de crise de ansiedade", "select", { options: yesNo }),
        field("historico_depressao", "Histórico de depressão", "select", { options: yesNo }),
        field("historico_automutilacao", "Histórico de automutilação", "select", { options: yesNo }),
        field("ideacao_suicida", "Histórico de ideação suicida", "select", { options: yesNo }),
        field("tentativa_suicidio", "Histórico de tentativa de suicídio", "select", { options: yesNo }),
        field("risco_atual", "Risco atual identificado", "select", { options: yesNo }),
        field("nivel_atencao", "Nível de atenção", "select", { options: ["Baixo", "Moderado", "Alto"] }),
        field("conduta_risco", "Conduta adotada", "textarea"),
        field("encaminhamento_risco", "Encaminhamento", "textarea"),
        field("observacoes_saude_mental", "Observações", "textarea", { span: 3 }),
      ],
    },
    {
      title: "5. Histórico médico geral",
      fields: [
        field("doencas_diagnosticadas", "Possui doenças diagnosticadas", "textarea"),
        field("medicamentos_continuos", "Faz uso de medicamentos contínuos", "textarea"),
        field("alergias", "Possui alergias", "textarea"),
        field("cirurgias", "Já realizou cirurgias", "textarea"),
        field("acompanhamento_medico", "Tem acompanhamento médico", "textarea"),
        field("deficiencia", "Possui deficiência física, sensorial ou intelectual", "textarea"),
        field("sono", "Sono"),
        field("alimentacao", "Alimentação"),
        field("atividade_fisica", "Atividade física"),
        field("uso_alcool", "Uso de álcool"),
        field("uso_tabaco", "Uso de tabaco"),
        field("uso_substancias", "Uso de outras substâncias"),
        field("observacoes_medicas", "Observações", "textarea", { span: 3 }),
      ],
    },
    {
      title: "6. Histórico familiar",
      fields: [
        field("composicao_familiar", "Composição familiar", "textarea"),
        field("com_quem_mora", "Com quem mora"),
        field("estado_civil_pais", "Estado civil dos pais"),
        field("relacao_mae", "Relação com mãe"),
        field("relacao_pai", "Relação com pai"),
        field("relacao_irmaos", "Relação com irmãos"),
        field("relacao_companheiro", "Relação com companheiro(a)"),
        field("relacao_filhos", "Relação com filhos"),
        field("conflitos_familiares", "Histórico de conflitos familiares", "textarea"),
        field("violencia_familiar", "Histórico de violência familiar", "textarea"),
        field("transtornos_familia", "Histórico de transtornos mentais na família", "textarea"),
        field("dependencia_quimica_familia", "Histórico de dependência química na família", "textarea"),
        field("rede_apoio_familiar", "Rede de apoio", "textarea", { span: 3 }),
      ],
    },
    {
      title: "7. Histórico social",
      fields: [
        field("amigos_proximos", "Possui amigos próximos", "select", { options: yesNo }),
        field("vida_social", "Como é a vida social", "textarea"),
        field("grupos_comunidades", "Participa de grupos/comunidades", "textarea"),
        field("rede_apoio_social", "Tem rede de apoio", "select", { options: yesNo }),
        field("isolamento", "Sente-se isolado", "select", { options: yesNo }),
        field("dificuldade_relacionamento", "Tem dificuldade de relacionamento", "textarea"),
        field("eventos_recentes", "Eventos importantes recentes", "textarea"),
        field("situacao_moradia", "Situação de moradia"),
        field("situacao_financeira", "Situação financeira"),
        field("observacoes_sociais", "Observações", "textarea", { span: 3 }),
      ],
    },
    {
      title: "8. Histórico escolar ou profissional",
      fields: [
        field("profissao_atual", "Profissão atual"),
        field("local_trabalho", "Local de trabalho"),
        field("carga_horaria", "Carga horária"),
        field("satisfacao_trabalho", "Satisfação com o trabalho"),
        field("conflitos_trabalho", "Conflitos no trabalho", "textarea"),
        field("afastamento_inss", "Afastamento pelo INSS", "select", { options: yesNo }),
        field("dificuldades_profissionais", "Dificuldades profissionais", "textarea"),
        field("historico_demissoes", "Histórico de demissões", "textarea"),
        field("planos_profissionais", "Planos profissionais", "textarea"),
        field("escola", "Escola"),
        field("serie", "Série"),
        field("periodo", "Período"),
        field("desempenho_escolar", "Desempenho escolar"),
        field("dificuldades_aprendizagem", "Dificuldades de aprendizagem", "textarea"),
        field("relacionamento_colegas", "Relacionamento com colegas", "textarea"),
        field("relacionamento_professores", "Relacionamento com professores", "textarea"),
        field("bullying", "Histórico de bullying", "textarea"),
        field("faltas_escolares", "Faltas escolares"),
        field("mudancas_escola", "Mudanças de escola", "textarea"),
        field("observacoes_escola_trabalho", "Observações", "textarea", { span: 3 }),
      ],
    },
    {
      title: "9. Desenvolvimento infantil",
      fields: [
        field("gestacao_planejada", "Gestação planejada", "select", { options: yesNo }),
        field("intercorrencias_gestacao", "Intercorrências na gestação", "textarea"),
        field("tipo_parto", "Tipo de parto"),
        field("intercorrencias_parto", "Intercorrências no parto", "textarea"),
        field("amamentacao", "Amamentação"),
        field("desenvolvimento_motor", "Desenvolvimento motor", "textarea"),
        field("desenvolvimento_fala", "Desenvolvimento da fala", "textarea"),
        field("controle_esfincteriano", "Controle esfincteriano"),
        field("sono_infancia", "Sono na infância"),
        field("alimentacao_infancia", "Alimentação na infância"),
        field("doencas_infancia", "Histórico de doenças na infância", "textarea"),
        field("socializacao_infancia", "Socialização na infância", "textarea"),
        field("comportamentos_marcantes", "Comportamentos marcantes", "textarea", { span: 3 }),
      ],
    },
    {
      title: "10. Aspectos emocionais e comportamentais",
      fields: [
        field("humor_predominante", "Humor predominante"),
        field("ansiedade", "Ansiedade", "select", { options: escala }),
        field("irritabilidade", "Irritabilidade", "select", { options: escala }),
        field("choro_frequente", "Choro frequente", "select", { options: escala }),
        field("medos", "Medos", "textarea"),
        field("fobias", "Fobias", "textarea"),
        field("compulsoes", "Compulsões", "textarea"),
        field("alteracoes_sono", "Alterações de sono", "textarea"),
        field("alteracoes_apetite", "Alterações de apetite", "textarea"),
        field("dificuldade_concentracao", "Dificuldade de concentração", "select", { options: escala }),
        field("impulsividade", "Impulsividade", "select", { options: escala }),
        field("agressividade", "Agressividade", "select", { options: escala }),
        field("isolamento_comportamental", "Isolamento", "select", { options: escala }),
        field("baixa_autoestima", "Baixa autoestima", "select", { options: escala }),
        field("culpa", "Culpa", "textarea"),
        field("luto", "Luto", "textarea"),
        field("traumas", "Traumas", "textarea"),
        field("observacoes_emocionais", "Observações", "textarea", { span: 3 }),
      ],
    },
    {
      title: "11. Rotina atual",
      fields: [
        field("horario_acorda", "Horário que acorda", "time"),
        field("horario_dorme", "Horário que dorme", "time"),
        field("qualidade_sono", "Qualidade do sono"),
        field("rotina_trabalho_estudo", "Rotina de trabalho/estudo", "textarea"),
        field("alimentacao_rotina", "Alimentação", "textarea"),
        field("atividades_lazer", "Atividades de lazer", "textarea"),
        field("atividade_fisica_rotina", "Atividade física"),
        field("tempo_telas", "Tempo em telas/celular"),
        field("uso_redes_sociais", "Uso de redes sociais"),
        field("momentos_descanso", "Momentos de descanso", "textarea"),
        field("fontes_estresse", "Principais fontes de estresse", "textarea", { span: 3 }),
      ],
    },
    {
      title: "12. Relacionamentos",
      fields: [
        field("estado_civil_atual", "Estado civil atual"),
        field("relacionamento_afetivo_atual", "Relacionamento afetivo atual", "textarea"),
        field("qualidade_relacionamento", "Qualidade do relacionamento", "textarea"),
        field("historico_relacionamentos", "Histórico de relacionamentos", "textarea"),
        field("dificuldades_afetivas", "Dificuldades afetivas", "textarea"),
        field("sexualidade", "Sexualidade, se pertinente ao caso", "textarea"),
        field("conflitos_conjugais", "Conflitos conjugais", "textarea"),
        field("rede_apoio_afetiva", "Rede de apoio afetiva", "textarea"),
        field("observacoes_relacionamentos", "Observações", "textarea", { span: 3 }),
      ],
    },
    {
      title: "13. Violência, trauma ou risco",
      fields: [
        field("violencia_fisica", "Histórico de violência física", "textarea"),
        field("violencia_psicologica", "Histórico de violência psicológica", "textarea"),
        field("violencia_sexual", "Histórico de violência sexual", "textarea"),
        field("negligencia", "Histórico de negligência", "textarea"),
        field("abuso", "Histórico de abuso", "textarea"),
        field("acidente_traumatico", "Histórico de acidente traumático", "textarea"),
        field("perdas_importantes", "Histórico de perdas importantes", "textarea"),
        field("situacao_risco_atual", "Situação de risco atual", "textarea"),
        field("medidas_protetivas", "Medidas protetivas", "textarea"),
        field("encaminhamentos_necessarios", "Encaminhamentos necessários", "textarea"),
        field("observacoes_sigilosas_trauma", "Observações sigilosas", "textarea", { span: 3 }),
      ],
    },
    {
      title: "14. Objetivos terapêuticos",
      fields: [
        field("objetivo_paciente", "Objetivo principal do paciente", "textarea", { required: true }),
        field("objetivos_secundarios", "Objetivos secundários", "textarea"),
        field("objetivo_profissional", "Objetivo definido pelo profissional", "textarea", { required: true }),
        field("expectativa_frequencia", "Expectativa de frequência"),
        field("previsao_acompanhamento", "Previsão inicial de acompanhamento"),
        field("criterios_evolucao", "Critérios de evolução", "textarea"),
        field("criterios_alta", "Critérios de alta", "textarea"),
      ],
    },
    {
      title: "15. Impressão inicial do profissional",
      fields: [
        field("observacoes_clinicas_iniciais", "Observações clínicas iniciais", "textarea", { required: true }),
        field("hipoteses_iniciais", "Hipóteses iniciais", "textarea"),
        field("demandas_identificadas", "Demandas identificadas", "textarea"),
        field("fatores_risco", "Fatores de risco", "textarea"),
        field("fatores_protecao", "Fatores de proteção", "textarea"),
        field("conduta_inicial", "Conduta inicial", "textarea", { required: true }),
        field("encaminhamentos", "Encaminhamentos", "textarea"),
        field("plano_terapeutico_inicial", "Plano terapêutico inicial", "textarea", { span: 3 }),
      ],
    },
    {
      title: "16. Termos e autorizações",
      fields: [
        field("termo_consentimento", "Termo de consentimento assinado", "select", { options: yesNo }),
        field("autorizacao_online", "Autorização para atendimento online", "select", { options: yesNo }),
        field("autorizacao_responsavel_legal", "Autorização do responsável legal", "select", { options: yesNo }),
        field("autorizacao_whatsapp", "Autorização para contato por WhatsApp", "select", { options: yesNo }),
        field("autorizacao_recibo", "Autorização para emissão de recibo", "select", { options: yesNo }),
        field("autorizacao_contato_terceiros", "Autorização para contato com escola/médico/outros profissionais", "select", { options: yesNo }),
        field("politica_privacidade", "Política de privacidade aceita", "select", { options: yesNo }),
        field("data_assinatura", "Data da assinatura", "date"),
        field("arquivo_anexado", "Arquivo anexado"),
      ],
    },
  ];

  const evolutionFields = [
    field("data_sessao", "Data da sessão", "date", { required: true }),
    field("profissional_id", "Profissional", "professional", { required: true }),
    field("sessao_numero", "Sessão nº", "number"),
    field("modalidade", "Modalidade", "select", { options: modalidade }),
    field("compareceu", "Paciente compareceu", "select", { options: yesNo }),
    field("resumo", "Resumo da sessão", "textarea", { span: 3, required: true }),
    field("intervencoes", "Intervenções realizadas", "textarea"),
    field("resposta_paciente", "Resposta do paciente", "textarea"),
    field("orientacoes", "Orientações", "textarea"),
    field("encaminhamentos", "Encaminhamentos", "textarea"),
    field("plano_proxima_sessao", "Plano para próxima sessão", "textarea"),
    field("observacoes_sigilosas", "Observações sigilosas", "textarea"),
  ];

  const professionalFields = [
    field("nome", "Nome", "text", { required: true, span: 2 }),
    field("cpf", "CPF"),
    field("crp", "CRP"),
    field("telefone", "Telefone", "tel"),
    field("email", "E-mail", "email"),
    field("especialidade", "Especialidade"),
    field("dias_atendimento", "Dias de atendimento"),
    field("horarios_disponiveis", "Horários disponíveis"),
    field("valor_padrao_sessao", "Valor padrão da sessão", "number"),
    field("percentual_repasse", "Percentual de repasse", "number"),
    field("status", "Status", "select", { options: ["Ativo", "Inativo"] }),
    field("observacoes", "Observações", "textarea", { span: 3 }),
  ];

  const appointmentFields = [
    field("paciente_id", "Paciente", "patient"),
    field("profissional_id", "Profissional", "professional", { required: true }),
    field("inicio", "Data e horário inicial", "datetime-local", { required: true }),
    field("fim", "Data e horário final", "datetime-local"),
    field("status", "Status", "select", { options: statusAgenda, required: true }),
    field("modalidade", "Modalidade", "select", { options: modalidade }),
    field("tipo_atendimento", "Tipo de atendimento"),
    field("valor", "Valor", "number"),
    field("observacoes", "Observações", "textarea", { span: 3 }),
  ];

  const paymentFields = [
    field("paciente_id", "Paciente", "patient", { required: true }),
    field("profissional_id", "Profissional", "professional"),
    field("data_sessao", "Data da sessão", "date"),
    field("data_pagamento", "Data do pagamento", "date"),
    field("valor", "Valor", "money", { required: true }),
    field("status", "Status", "select", { options: statusFinanceiro, required: true }),
    field("forma_pagamento", "Forma de pagamento", "select", { options: formasPagamento }),
    field("observacoes", "Observações", "textarea", { span: 3 }),
  ];

  document.addEventListener("DOMContentLoaded", init);

  function field(name, label, type = "text", config = {}) {
    return { name, label, type, ...config };
  }

  async function init() {
    document.getElementById("loginForm").addEventListener("submit", handleLogin);
    document.getElementById("logoutButton").addEventListener("click", logout);
    document.getElementById("quickNewPatient").addEventListener("click", () => openPatientForm());
    document.getElementById("changePasswordButton").addEventListener("click", () => openMyPasswordModal());
    document.querySelectorAll(".nav-item").forEach((button) => {
      button.addEventListener("click", () => {
        const view = button.dataset.view;
        if (!canOpenView(view)) return;
        state.view = view;
        document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.view === view));
        render();
      });
    });

    await loadClinicConfig(false);
    await loadLoginUsers();
    applyClinicConfig();

    if (state.token) {
      try {
        const response = await api("/me");
        state.user = response.user;
        await startApp();
      } catch (error) {
        localStorage.removeItem("clinic_token");
        state.token = "";
        showLogin();
      }
    } else {
      showLogin();
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const errorBox = document.getElementById("loginError");
    errorBox.textContent = "";
    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      const response = await api("/login", { method: "POST", body: payload, auth: false });
      state.token = response.token;
      state.user = response.user;
      localStorage.setItem("clinic_token", state.token);
      await startApp();
    } catch (error) {
      errorBox.textContent = error.message;
    }
  }

  async function startApp() {
    document.getElementById("loginScreen").classList.add("is-hidden");
    document.getElementById("appShell").classList.remove("is-hidden");
    document.getElementById("userBadge").textContent = `${state.user.nome} · ${state.user.perfil}`;
    applyPermissions();
    await loadClinicConfig(true);
    applyClinicConfig();
    await loadBaseData();
    render();
  }

  function showLogin() {
    document.getElementById("loginScreen").classList.remove("is-hidden");
    document.getElementById("appShell").classList.add("is-hidden");
    loadLoginUsers();
  }

  function logout() {
    localStorage.removeItem("clinic_token");
    state.token = "";
    state.user = null;
    showLogin();
  }

  function applyPermissions() {
    if (state.user && !canOpenView(state.view)) state.view = "dashboard";
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle("is-hidden", !canOpenView(item.dataset.view));
      item.classList.toggle("is-active", item.dataset.view === state.view);
    });
  }

  function isAdminLikeRole(role = state.user?.perfil) {
    return ["Administrador", "Coordenação", "Coordenacao", "Administrativo", "Financeiro"].includes(role);
  }

  function canSeeFinance(role = state.user?.perfil) {
    return ["Administrador", "Coordenação", "Coordenacao", "Financeiro"].includes(role);
  }

  function canOpenView(view) {
    if (!state.user) return false;
    const role = state.user.perfil;
    if (["Administrador", "Coordenação", "Coordenacao", "Financeiro"].includes(role)) return true;
    if (role === "Administrativo") return view !== "financeiro";
    const viewMap = {
      Recepcao: ["dashboard", "pacientes", "agenda", "configuracoes"],
      "Recepção": ["dashboard", "pacientes", "agenda", "configuracoes"],
      Psicologo: ["dashboard", "pacientes", "agenda", "prontuarios", "contratos", "comprovantes"],
      "Psicólogo": ["dashboard", "pacientes", "agenda", "prontuarios", "contratos", "comprovantes"],
    };
    return (viewMap[role] || []).includes(view);
  }

  async function loadBaseData() {
    const [pacientes, profissionais] = await Promise.all([
      api("/pacientes").then((res) => res.pacientes || []),
      api("/profissionais").then((res) => res.profissionais || []),
    ]);
    state.pacientes = pacientes;
    state.profissionais = profissionais;
    if (!state.selectedPatientId && pacientes.length) state.selectedPatientId = pacientes[0].id;
  }

  async function loadLoginUsers() {
    const select = document.getElementById("loginUserSelect");
    if (!select) return;
    try {
      const response = await api("/usuarios_login", { auth: false });
      state.loginUsers = response.usuarios || [];
      const previous = select.value;
      select.innerHTML = state.loginUsers.length
        ? `<option value="">Selecione o usuário</option>${state.loginUsers.map((user) => `<option value="${escapeAttr(user.usuario)}">${escapeHtml(user.nome)} · ${escapeHtml(user.perfil)}</option>`).join("")}`
        : `<option value="">Nenhum usuário ativo cadastrado</option>`;
      if (previous && state.loginUsers.some((user) => user.usuario === previous)) {
        select.value = previous;
      }
    } catch (error) {
      select.innerHTML = `<option value="">Não foi possível carregar usuários</option>`;
    }
  }

  function apiUrlCandidates(path) {
    const endpoint = path.startsWith("/") ? path : `/${path}`;
    const bases = [];
    if (typeof window.CLINIC_API_BASE === "string" && window.CLINIC_API_BASE.trim()) {
      bases.push(window.CLINIC_API_BASE.trim().replace(/\/$/, ""));
    }
    const script = document.currentScript || document.querySelector("script[src$='app.js']");
    const scriptPath = script?.src ? new URL(script.src, window.location.href).pathname : window.location.pathname;
    const scriptBase = scriptPath.replace(/\/[^/]*$/, "");
    const pageBase = window.location.pathname.endsWith("/")
      ? window.location.pathname.replace(/\/$/, "")
      : window.location.pathname.replace(/\/[^/]*$/, "");
    [scriptBase, pageBase, ""].forEach((base) => {
      bases.push(`${base}/api`.replace(/\/{2,}/g, "/"));
    });
    return [...new Set(bases.map((base) => `${base || "/api"}${endpoint}`))];
  }

  async function api(path, options = {}) {
    const method = options.method || "GET";
    const headers = { "Content-Type": "application/json" };
    if (options.auth !== false && state.token) headers.Authorization = `Bearer ${state.token}`;
    const urls = apiUrlCandidates(path);
    let lastError = null;
    for (let index = 0; index < urls.length; index += 1) {
      try {
        const response = await fetch(urls[index], {
          method,
          headers,
          body: options.body ? JSON.stringify(options.body) : undefined,
        });
        const text = await response.text();
        const isJson = (response.headers.get("Content-Type") || "").includes("application/json");
        if (!isJson) {
          lastError = new Error("A API não respondeu corretamente. Verifique se o backend Python está rodando.");
          if (index < urls.length - 1) continue;
          throw lastError;
        }
        const data = text ? JSON.parse(text) : {};
        if (response.status === 401) {
          localStorage.removeItem("clinic_token");
          state.token = "";
          state.user = null;
          showLogin();
          throw new Error("Sessão expirada. Entre novamente.");
        }
        if (!response.ok) {
          lastError = new Error(data.error || "Não foi possível concluir a operação.");
          if (response.status === 404 && index < urls.length - 1) continue;
          throw lastError;
        }
        return data;
      } catch (error) {
        lastError = error;
        if (index < urls.length - 1 && !String(error.message || "").includes("Sessão expirada")) continue;
        throw error;
      }
    }
    throw lastError || new Error("Não foi possível conectar à API.");
  }

  async function loadClinicConfig(authenticated = true) {
    try {
      const path = authenticated && state.token ? "/configuracoes" : "/configuracoes_public";
      const response = await api(path, { auth: authenticated && Boolean(state.token) });
      state.config = response.configuracoes || {};
    } catch (error) {
      state.config = state.config || {};
    }
  }

  function applyClinicConfig() {
    const config = state.config || {};
    const clinicName = config.nome_clinica || "ClínicaPsi";
    const subtitle = config.subtitulo || "Gestão interna de pacientes";
    document.querySelectorAll(".brand-lockup strong").forEach((item) => {
      item.textContent = clinicName;
    });
    document.querySelectorAll(".brand-lockup span:not(.brand-mark)").forEach((item) => {
      item.textContent = subtitle;
    });
    document.querySelectorAll(".brand-mark").forEach((mark) => {
      if (config.logo_data_url) {
        mark.classList.add("has-logo");
        mark.innerHTML = `<img src="${escapeAttr(config.logo_data_url)}" alt="${escapeAttr(clinicName)}">`;
      } else {
        mark.classList.remove("has-logo");
        mark.textContent = initials(clinicName);
      }
    });
  }

  function render() {
    const root = document.getElementById("viewRoot");
    const titles = {
      dashboard: "Dashboard",
      pacientes: "Pacientes",
      agenda: "Agenda",
      prontuarios: "Prontuários",
      financeiro: "Financeiro",
      profissionais: "Profissionais",
      contratos: "Contratos",
      comprovantes: "Comprovantes",
      relatorios: "Relatórios",
      usuarios: "Usuários",
      configuracoes: "Configurações",
    };
    document.getElementById("pageTitle").textContent = titles[state.view] || "Sistema";
    document.getElementById("contextLabel").textContent = state.user ? `${state.user.perfil} · Área interna` : "Área interna";
    const renderers = {
      dashboard: renderDashboard,
      pacientes: renderPatients,
      agenda: renderAgenda,
      prontuarios: renderRecords,
      financeiro: renderFinance,
      profissionais: renderProfessionals,
      contratos: renderContracts,
      comprovantes: renderAttendanceProof,
      relatorios: renderReports,
      usuarios: renderUsers,
      configuracoes: renderSettings,
    };
    root.innerHTML = "";
    (renderers[state.view] || renderDashboard)(root);
  }

  async function renderDashboard(root) {
    root.innerHTML = `<div class="empty-state">Carregando painel...</div>`;
    try {
      const data = await api("/dashboard");
      const financeMetrics = canSeeFinance()
        ? `${metric("Pagamentos pendentes", formatMoney(data.pagamentos_pendentes))}
          ${metric("Faturamento no mês", formatMoney(data.faturamento_mes))}`
        : "";
      root.innerHTML = `
        <div class="metric-grid">
          ${metric("Pacientes ativos", data.pacientes_ativos)}
          ${metric("Atendimentos hoje", data.atendimentos_hoje)}
          ${financeMetrics}
        </div>
        <div class="grid two" style="margin-top:16px">
          <section class="panel">
            <div class="panel-header"><h2>Agenda de hoje</h2><button class="secondary-button" data-action="new-appointment">Agendar</button></div>
            <div class="panel-body">${renderSimpleSchedule(data.agenda_hoje)}</div>
          </section>
          <section class="panel">
            <div class="panel-header"><h2>Faltas recentes</h2><span class="badge amber">Acompanhamento</span></div>
            <div class="panel-body">${renderSimpleSchedule(data.faltas_recentes)}</div>
          </section>
        </div>
      `;
      root.querySelector("[data-action='new-appointment']").addEventListener("click", () => openAppointmentForm());
    } catch (error) {
      root.innerHTML = errorState(error.message);
    }
  }

  function metric(label, value) {
    return `<article class="metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></article>`;
  }

  function renderSimpleSchedule(items = []) {
    if (!items.length) return `<div class="empty-state">Nenhum registro para mostrar.</div>`;
    return `<div class="list">${items.map((item) => `
      <article class="list-item">
        <div class="agenda-time">${escapeHtml(formatTime(item.inicio))}</div>
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(item.paciente_nome || "Horário bloqueado")}</p>
          <p class="list-item-meta">${escapeHtml(item.profissional_nome || "")} · ${escapeHtml(item.status || "")}</p>
        </div>
        ${statusBadge(item.status)}
      </article>
    `).join("")}</div>`;
  }

  async function renderPatients(root) {
    await loadBaseData();
    const selected = selectedPatient();
    root.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-filters">
          <input id="patientSearch" placeholder="Buscar por nome, CPF, telefone ou código">
          <select id="patientStatusFilter">
            <option value="">Todos os status</option>
            ${statusPaciente.map((item) => `<option>${escapeHtml(item)}</option>`).join("")}
          </select>
        </div>
        <button class="primary-button" id="newPatientButton">Novo paciente</button>
      </div>
      <div class="layout-split">
        <section class="panel">
          <div class="panel-header">
            <h2>Lista de pacientes</h2>
            <span class="badge">${state.pacientes.length}</span>
          </div>
          <div class="panel-body">
            <div id="patientList" class="list"></div>
          </div>
        </section>
        <section id="patientDetail">${renderPatientDetail(selected)}</section>
      </div>
    `;
    const search = root.querySelector("#patientSearch");
    const statusFilter = root.querySelector("#patientStatusFilter");
    const renderList = () => {
      const q = normalize(search.value);
      const st = statusFilter.value;
      const filtered = state.pacientes.filter((patient) => {
        const haystack = normalize([
          patient.nome_completo,
          patient.cpf,
          onlyDigits(patient.cpf),
          patient.telefone_principal,
          onlyDigits(patient.telefone_principal),
          patient.whatsapp,
          onlyDigits(patient.whatsapp),
          patient.codigo_interno,
        ].join(" "));
        return (!q || haystack.includes(q)) && (!st || patient.status_paciente === st);
      });
      root.querySelector("#patientList").innerHTML = filtered.length ? filtered.map(renderPatientListItem).join("") : `<div class="empty-state">Nenhum paciente encontrado.</div>`;
      root.querySelectorAll("[data-patient-id]").forEach((item) => item.addEventListener("click", () => {
        state.selectedPatientId = item.dataset.patientId;
        state.selectedPatientTab = "dados";
        renderPatients(root);
      }));
    };
    search.addEventListener("input", renderList);
    statusFilter.addEventListener("change", renderList);
    root.querySelector("#newPatientButton").addEventListener("click", () => openPatientForm());
    attachPatientDetailEvents(root);
    renderList();
  }

  function renderPatientListItem(patient) {
    const active = patient.id === state.selectedPatientId ? "style=\"border-color: var(--brand); background:#f7fcfa\"" : "";
    return `
      <button class="list-item" data-patient-id="${escapeAttr(patient.id)}" ${active}>
        <span class="person-avatar">${escapeHtml(initials(patient.nome_completo))}</span>
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(patient.nome_completo)}</p>
          <p class="list-item-meta">${escapeHtml(patient.codigo_interno || "")} · ${escapeHtml(formatPhone(patient.telefone_principal || patient.whatsapp) || "sem telefone")}</p>
        </div>
        ${statusBadge(patient.status_paciente)}
      </button>
    `;
  }

  function renderPatientDetail(patient) {
    if (!patient) return `<section class="panel"><div class="panel-body"><div class="empty-state">Cadastre ou selecione um paciente.</div></div></section>`;
    let tabs = [
      ["dados", "Dados cadastrais"],
      ["agenda", "Agenda"],
      ["anamnese", "Anamnese"],
      ["evolucoes", "Prontuário"],
      ["financeiro", "Financeiro"],
      ["contratos", "Contratos"],
      ["documentos", "Documentos"],
      ["historico", "Histórico"],
    ];
    if (["Recepcao", "Recepção"].includes(state.user?.perfil)) tabs = tabs.filter(([id]) => ["dados", "agenda"].includes(id));
    if (state.user?.perfil === "Administrativo") tabs = tabs.filter(([id]) => id !== "financeiro");
    if (["Psicologo", "Psicólogo"].includes(state.user?.perfil)) tabs = tabs.filter(([id]) => id !== "financeiro");
    if (!tabs.some(([id]) => id === state.selectedPatientTab)) state.selectedPatientTab = tabs[0][0];
    const currentTab = state.selectedPatientTab;
    return `
      <section class="panel">
        <div class="panel-header">
          <div class="patient-summary">
            <strong>${escapeHtml(patient.nome_completo)}</strong>
            <div class="button-row">
              ${statusBadge(patient.status_paciente)}
              <span class="badge blue">${escapeHtml(displayProfessional(patient.profissional_responsavel))}</span>
            </div>
          </div>
          <div class="button-row">
            ${whatsappButton(patient)}
            <button class="secondary-button" data-action="print-intake">Imprimir ficha</button>
            <button class="primary-button" data-action="edit-patient">Editar cadastro</button>
          </div>
        </div>
        <div class="tabs">
          ${tabs.map(([id, label]) => `<button class="tab-button ${currentTab === id ? "is-active" : ""}" data-tab="${id}">${label}</button>`).join("")}
        </div>
        <div class="panel-body" id="patientTabBody">${renderPatientTab(patient, currentTab)}</div>
      </section>
    `;
  }

  function renderPatientTab(patient, tab) {
    if (tab === "dados") {
      return `
        <div class="grid three">
          ${summaryRow("Código interno", patient.codigo_interno)}
          ${summaryRow("CPF", formatCpf(patient.cpf))}
          ${summaryRow("Nascimento", formatDate(patient.data_nascimento))}
          ${summaryRow("Telefone", formatPhone(patient.telefone_principal || patient.whatsapp))}
          ${summaryRow("E-mail", patient.email)}
          ${summaryRow("Endereço", fullAddress(patient), "span-2")}
          ${summaryRow("Responsável", patient.responsavel_nome || "Não informado")}
          ${summaryRow("Convênio", patient.convenio === "Sim" ? patient.nome_convenio || "Sim" : "Não")}
          ${summaryRow("Valor padrão", patient.valor_padrao_sessao ? formatMoney(patient.valor_padrao_sessao) : "Não informado")}
        </div>
      `;
    }
    if (tab === "agenda") return `<div id="patientAgendaBox" class="empty-state">Carregando agenda do paciente...</div>`;
    if (tab === "anamnese") {
      return `
        <div class="button-row" style="margin-bottom:14px">
          <button class="primary-button" data-action="open-anamnese">Abrir ficha clínica</button>
          <button class="secondary-button" data-action="print-intake">Imprimir ficha para preenchimento</button>
          <label class="secondary-button" style="display:inline-flex">Anexar ficha preenchida<input data-upload-type="Ficha cadastral/anamnese preenchida" type="file" hidden></label>
        </div>
        <div class="risk-note">Área clínica restrita. Recepção e financeiro não devem acessar queixa, anamnese, evolução ou observações sigilosas.</div>
      `;
    }
    if (tab === "evolucoes") return `<div id="patientEvolutionsBox" class="empty-state">Carregando evoluções...</div>`;
    if (tab === "financeiro") return `<div id="patientPaymentsBox" class="empty-state">Carregando pagamentos...</div>`;
    if (tab === "contratos") {
      return `
        <div class="button-row" style="margin-bottom:14px">
          <button class="primary-button" data-action="new-contract-patient">Criar contrato</button>
          <label class="secondary-button" style="display:inline-flex">Anexar contrato assinado<input data-upload-type="Contrato assinado" type="file" hidden></label>
        </div>
        <div id="patientContractsBox" class="empty-state">Carregando contratos...</div>
      `;
    }
    if (tab === "documentos") {
      return `
        <div class="button-row" style="margin-bottom:14px">
          <label class="primary-button" style="display:inline-flex">Anexar documento<input data-upload-type="Documento do paciente" type="file" hidden></label>
        </div>
        <div id="patientDocumentsBox" class="empty-state">Carregando documentos...</div>
      `;
    }
    return `<div id="patientLogsBox" class="empty-state">Carregando histórico de ações...</div>`;
  }

  function attachPatientDetailEvents(root) {
    const patient = selectedPatient();
    if (!patient) return;
    root.querySelector("[data-action='edit-patient']")?.addEventListener("click", () => openPatientForm(patient));
    root.querySelector("[data-action='open-whatsapp']")?.addEventListener("click", () => openWhatsApp(patient));
    root.querySelectorAll("[data-action='print-intake']").forEach((button) => button.addEventListener("click", () => printIntakeForm(patient)));
    root.querySelectorAll("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        state.selectedPatientTab = button.dataset.tab;
        renderPatients(root);
      });
    });
    root.querySelector("[data-action='open-anamnese']")?.addEventListener("click", () => openAnamneseForm(patient));
    root.querySelector("[data-action='new-contract-patient']")?.addEventListener("click", () => openContractEditor(patient));
    root.querySelectorAll("[data-upload-type]").forEach((input) => {
      input.addEventListener("change", () => {
        if (input.files?.[0]) uploadDocument(patient.id, input.dataset.uploadType, input.files[0]);
      });
    });
    if (state.selectedPatientTab === "agenda") loadPatientAgenda(patient.id);
    if (state.selectedPatientTab === "evolucoes") loadPatientEvolutions(patient.id);
    if (state.selectedPatientTab === "financeiro") loadPatientPayments(patient.id);
    if (state.selectedPatientTab === "contratos") loadPatientContracts(patient.id);
    if (state.selectedPatientTab === "documentos") loadPatientDocuments(patient.id);
    if (state.selectedPatientTab === "historico") loadPatientLogs(patient.id);
  }

  async function loadPatientAgenda(patientId) {
    const box = document.getElementById("patientAgendaBox");
    const { agendamentos } = await api("/agendamentos");
    const items = agendamentos.filter((item) => item.paciente_id === patientId);
    box.outerHTML = items.length ? `<div class="list">${items.map(renderAgendaCard).join("")}</div>` : `<div class="empty-state">Nenhum agendamento para este paciente.</div>`;
  }

  async function loadPatientEvolutions(patientId) {
    const box = document.getElementById("patientEvolutionsBox");
    const { evolucoes } = await api(`/evolucoes?paciente_id=${encodeURIComponent(patientId)}`);
    box.outerHTML = `
      <div class="button-row" style="margin-bottom:14px"><button class="primary-button" id="newEvolutionForPatient">Nova evolução</button></div>
      ${evolucoes.length ? `<div class="list">${evolucoes.map(renderEvolutionCard).join("")}</div>` : `<div class="empty-state">Nenhuma evolução registrada.</div>`}
    `;
    document.getElementById("newEvolutionForPatient")?.addEventListener("click", () => openEvolutionForm(selectedPatient()));
    attachEvolutionActions(document, evolucoes, selectedPatient());
  }

  async function loadPatientPayments(patientId) {
    const box = document.getElementById("patientPaymentsBox");
    const { pagamentos } = await api(`/pagamentos?paciente_id=${encodeURIComponent(patientId)}`);
    box.outerHTML = `
      <div class="button-row" style="margin-bottom:14px"><button class="primary-button" id="newPaymentForPatient">Novo pagamento</button></div>
      ${pagamentos.length ? table(["Data", "Valor", "Status", "Forma"], pagamentos.map((item) => [formatDate(item.data_sessao || item.data_pagamento), formatMoney(item.valor), item.status, item.forma_pagamento])) : `<div class="empty-state">Nenhum pagamento registrado.</div>`}
    `;
    document.getElementById("newPaymentForPatient")?.addEventListener("click", () => openPaymentForm({ paciente_id: patientId }));
  }

  async function loadPatientContracts(patientId) {
    const box = document.getElementById("patientContractsBox");
    const { contratos } = await api(`/contratos?paciente_id=${encodeURIComponent(patientId)}`);
    box.outerHTML = contratos.length ? `<div class="list">${contratos.map(renderContractCard).join("")}</div>` : `<div class="empty-state">Nenhum contrato salvo.</div>`;
    document.querySelectorAll("[data-contract-id]").forEach((button) => button.addEventListener("click", () => {
      const contract = contratos.find((item) => item.id === button.dataset.contractId);
      openContractEditor(selectedPatient(), contract);
    }));
  }

  async function loadPatientDocuments(patientId) {
    const box = document.getElementById("patientDocumentsBox");
    const { documentos } = await api(`/documentos?paciente_id=${encodeURIComponent(patientId)}`);
    box.outerHTML = renderDocumentsList(documentos);
  }

  async function loadPatientLogs(patientId) {
    const box = document.getElementById("patientLogsBox");
    const { logs } = await api("/logs_acesso?limit=80");
    const filtered = logs.filter((item) => item.entidade_id === patientId || (item.detalhes || "").includes(patientId));
    box.outerHTML = filtered.length ? table(["Data", "Usuário", "Ação", "Entidade"], filtered.map((item) => [formatDateTime(item.created_at), item.usuario_nome || "", item.acao, item.entidade || ""])) : `<div class="empty-state">Nenhuma ação registrada para este paciente.</div>`;
  }

  async function openPatientForm(patient = null) {
    const modal = openModal(patient ? "Editar paciente" : "Novo paciente", "Cadastro completo");
    const form = buildForm(patientGroups, {
      data_cadastro: new Date().toISOString().slice(0, 10),
      paciente_ativo: "Sim",
      status_paciente: "Ativo",
      ...patient,
    });
    modal.body.appendChild(form);
    setupCepLookup(form);
    setupBirthdateAutoAge(form);
    const actions = document.createElement("div");
    actions.className = "button-row";
    actions.style.marginTop = "18px";
    actions.innerHTML = `<button class="primary-button" type="submit">Salvar paciente</button><button class="ghost-button" type="button" data-close>Cancelar</button>`;
    form.appendChild(actions);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = collectForm(form);
      try {
        const result = await api(patient ? `/pacientes/${patient.id}` : "/pacientes", { method: patient ? "PUT" : "POST", body: data });
        toast("Paciente salvo.");
        closeModal(modal.root);
        await loadBaseData();
        state.selectedPatientId = result.paciente.id;
        state.selectedPatientTab = "dados";
        state.view = "pacientes";
        render();
      } catch (error) {
        toast(error.message, true);
      }
    });
    actions.querySelector("[data-close]").addEventListener("click", () => closeModal(modal.root));
  }

  function setupCepLookup(form) {
    const cepInput = form.querySelector("[name='cep']");
    if (!cepInput) return;
    const status = document.createElement("span");
    status.className = "muted small";
    status.textContent = "Digite o CEP para preencher endereço, bairro, cidade e estado.";
    cepInput.closest("label").appendChild(status);
    let lastCep = "";
    cepInput.addEventListener("input", async () => {
      const cep = cepInput.value.replace(/\D/g, "");
      if (cep.length !== 8 || cep === lastCep) return;
      lastCep = cep;
      status.textContent = "Buscando endereço pelo CEP...";
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await response.json();
        if (data.erro) {
          status.textContent = "CEP não encontrado. Preencha manualmente.";
          return;
        }
        setFieldValue(form, "endereco_completo", data.logradouro || "");
        setFieldValue(form, "bairro", data.bairro || "");
        setFieldValue(form, "cidade", data.localidade || "");
        setFieldValue(form, "estado", data.uf || "");
        if (data.complemento && !getFieldValue(form, "complemento")) setFieldValue(form, "complemento", data.complemento);
        status.textContent = "Endereço preenchido. Informe número e complemento, se houver.";
        const numero = form.querySelector("[name='numero']");
        if (numero) numero.focus();
      } catch (error) {
        status.textContent = "Não foi possível consultar o CEP agora. Preencha manualmente.";
      }
    });
  }

  function setupBirthdateAutoAge(form) {
    const birth = form.querySelector("[name='data_nascimento']");
    const age = form.querySelector("[name='idade']");
    if (!birth || !age) return;
    birth.addEventListener("change", () => {
      if (!birth.value) return;
      const years = calculateAge(birth.value);
      if (years >= 0) age.value = years;
    });
  }

  function buildForm(groups, values = {}) {
    const form = document.createElement("form");
    form.className = "dynamic-form";
    groups.forEach((group) => {
      const section = document.createElement("section");
      section.className = "form-section";
      section.innerHTML = `<h3>${escapeHtml(group.title)}</h3>`;
      const grid = document.createElement("div");
      grid.className = "field-grid";
      group.fields.forEach((item) => grid.appendChild(renderField(item, values[item.name])));
      section.appendChild(grid);
      form.appendChild(section);
    });
    applyInputMasks(form);
    return form;
  }

  function renderField(item, value = "") {
    const label = document.createElement("label");
    label.className = item.span ? `span-${item.span}` : "";
    const required = item.required ? "required" : "";
    label.append(document.createTextNode(item.label));
    let control;
    if (item.type === "textarea") {
      control = document.createElement("textarea");
    } else if (item.type === "select" || item.type === "professional" || item.type === "patient") {
      control = document.createElement("select");
      const options = item.type === "professional"
        ? state.profissionais.map((prof) => ({ value: prof.id, label: `${prof.nome}${prof.crp ? ` · ${prof.crp}` : ""}` }))
        : item.type === "patient"
          ? state.pacientes.map((patient) => ({ value: patient.id, label: patient.nome_completo }))
          : (item.options || []).map((option) => ({ value: option, label: option }));
      control.appendChild(new Option("Selecione", ""));
      options.forEach((option) => control.appendChild(new Option(option.label, option.value)));
    } else {
      control = document.createElement("input");
      control.type = item.type === "money" ? "text" : item.type || "text";
      if (item.type === "number") control.step = "0.01";
      if (item.type === "money") {
        control.inputMode = "decimal";
        control.placeholder = "0,00";
      }
    }
    control.name = item.name;
    if (required) control.required = true;
    if (item.cep) control.inputMode = "numeric";
    control.value = value ?? "";
    label.appendChild(control);
    return label;
  }

  function collectForm(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    Object.keys(data).forEach((key) => {
      if (typeof data[key] === "string") data[key] = data[key].trim();
    });
    return data;
  }

  function setFieldValue(form, name, value) {
    const input = form.querySelector(`[name='${CSS.escape(name)}']`);
    if (input) input.value = value || "";
  }

  function getFieldValue(form, name) {
    return form.querySelector(`[name='${CSS.escape(name)}']`)?.value || "";
  }

  function applyInputMasks(form) {
    const masks = [
      { names: ["cpf", "responsavel_cpf"], format: formatCpf },
      { names: ["cpf_cnpj_recibo"], format: formatCpfCnpj },
      { names: ["rg", "responsavel_rg"], format: formatRg },
      { names: ["cep"], format: formatCep },
      {
        names: [
          "telefone",
          "telefone_principal",
          "whatsapp",
          "telefone_secundario",
          "responsavel_telefone",
          "emergencia_telefone",
          "emergencia_whatsapp",
        ],
        format: formatPhone,
      },
    ];

    masks.forEach(({ names, format }) => {
      names.forEach((name) => {
        form.querySelectorAll(`[name='${CSS.escape(name)}']`).forEach((input) => {
          const apply = () => {
            input.value = format(input.value);
          };
          input.addEventListener("input", apply);
          input.addEventListener("blur", apply);
          apply();
        });
      });
    });
  }

  async function renderAgenda(root) {
    await Promise.all([loadBaseData(), loadAppointments()]);
    enforceAgendaScope();
    const filtered = filterAppointments();
    const professionalLocked = isProfessionalAgendaLocked();
    root.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-filters">
          <select id="agendaMode">
            <option value="dia">Dia</option>
            <option value="semana">Semana</option>
            <option value="mes">Mês</option>
          </select>
          <input id="agendaDate" type="date" value="${escapeAttr(state.agendaDate)}">
          <select id="agendaProfessional" ${professionalLocked ? "disabled" : ""}>
            ${professionalLocked ? "" : `<option value="">Todos os profissionais</option>`}
            ${professionalOptions()}
          </select>
        </div>
        <div class="button-row">
          <button class="secondary-button" id="blockTimeButton">Bloquear horário</button>
          <button class="primary-button" id="newAppointmentButton">Agendar sessão</button>
        </div>
      </div>
      ${isProfessionalAgendaLocked() && !state.user?.profissional_id ? `<div class="risk-note" style="margin-bottom:16px">Seu usuário de psicólogo ainda não está vinculado a um cadastro profissional. Peça ao administrador para vincular em Usuários.</div>` : ""}
      <section class="panel agenda-calendar-panel">
        <div class="panel-header">
          <h2>Calendário</h2>
          <span class="badge">${escapeHtml(monthName(state.agendaDate))}</span>
        </div>
        <div class="panel-body">${renderMonthCalendar()}</div>
      </section>
      <section class="panel">
        <div class="panel-header">
          <h2>${escapeHtml(agendaTitle())}</h2>
          <div class="button-row">
            <span class="badge blue">${filtered.length} registros</span>
            <button class="secondary-button" id="newAppointmentForDay" type="button">Novo atendimento neste dia</button>
          </div>
        </div>
        <div class="panel-body">
          ${filtered.length ? `<div class="calendar-list">${filtered.map(renderAgendaCard).join("")}</div>` : `<div class="empty-state">Nenhum horário nesse período.</div>`}
        </div>
      </section>
    `;
    root.querySelector("#agendaMode").value = state.agendaMode;
    root.querySelector("#agendaProfessional").value = state.agendaProfessional;
    root.querySelector("#agendaMode").addEventListener("change", (event) => {
      state.agendaMode = event.target.value;
      renderAgenda(root);
    });
    root.querySelector("#agendaDate").addEventListener("change", (event) => {
      state.agendaDate = event.target.value || new Date().toISOString().slice(0, 10);
      renderAgenda(root);
    });
    root.querySelector("#agendaProfessional").addEventListener("change", (event) => {
      if (professionalLocked) return;
      state.agendaProfessional = event.target.value;
      renderAgenda(root);
    });
    root.querySelector("#newAppointmentButton").addEventListener("click", () => openAppointmentForm());
    root.querySelector("#newAppointmentForDay").addEventListener("click", () => openAppointmentForm({ inicio: `${state.agendaDate}T09:00` }));
    root.querySelector("#blockTimeButton").addEventListener("click", () => openAppointmentForm({ status: "Bloqueado", tipo_atendimento: "Bloqueio de horário" }));
    root.querySelectorAll("[data-calendar-day]").forEach((button) => {
      button.addEventListener("click", () => {
        state.agendaDate = button.dataset.calendarDay;
        state.agendaMode = "dia";
        renderAgenda(root);
      });
    });
    root.querySelectorAll("[data-agenda-status]").forEach((button) => {
      button.addEventListener("click", () => updateAppointmentStatus(button.dataset.agendaId, button.dataset.agendaStatus));
    });
    root.querySelectorAll("[data-edit-agenda]").forEach((button) => {
      button.addEventListener("click", () => openAppointmentForm(state.agendamentos.find((item) => item.id === button.dataset.editAgenda)));
    });
  }

  async function loadAppointments() {
    const response = await api("/agendamentos");
    state.agendamentos = response.agendamentos || [];
  }

  function isProfessionalAgendaLocked() {
    return ["Psicologo", "Psicólogo"].includes(state.user?.perfil);
  }

  function enforceAgendaScope() {
    if (isProfessionalAgendaLocked()) {
      state.agendaProfessional = state.user.profissional_id || "__sem_profissional__";
    }
  }

  function filterAppointments() {
    const start = new Date(`${state.agendaDate}T00:00:00`);
    const end = new Date(start);
    if (state.agendaMode === "dia") end.setDate(end.getDate() + 1);
    if (state.agendaMode === "semana") end.setDate(end.getDate() + 7);
    if (state.agendaMode === "mes") end.setMonth(end.getMonth() + 1);
    return state.agendamentos
      .filter((item) => {
        const date = new Date(item.inicio);
        const insidePeriod = date >= start && date < end;
        const professionalMatches = !state.agendaProfessional || item.profissional_id === state.agendaProfessional;
        return insidePeriod && professionalMatches;
      })
      .sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
  }

  function agendaTitle() {
    if (state.agendaMode === "dia") return `Agenda de ${formatDate(state.agendaDate)}`;
    if (state.agendaMode === "semana") return `Semana iniciando em ${formatDate(state.agendaDate)}`;
    return `Mês a partir de ${formatDate(state.agendaDate)}`;
  }

  function renderMonthCalendar() {
    const base = new Date(`${state.agendaDate}T00:00:00`);
    const first = new Date(base.getFullYear(), base.getMonth(), 1);
    const last = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    const startOffset = first.getDay();
    const totalCells = Math.ceil((startOffset + last.getDate()) / 7) * 7;
    const today = new Date().toISOString().slice(0, 10);
    const appointmentsByDay = state.agendamentos.reduce((acc, item) => {
      const key = String(item.inicio || "").slice(0, 10);
      const professionalMatches = !state.agendaProfessional || item.profissional_id === state.agendaProfessional;
      if (key && professionalMatches) {
        acc[key] = acc[key] || [];
        acc[key].push(item);
      }
      return acc;
    }, {});
    Object.values(appointmentsByDay).forEach((items) => {
      items.sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
    });
    const cells = Array.from({ length: totalCells }, (_, index) => {
      const dayNumber = index - startOffset + 1;
      if (dayNumber < 1 || dayNumber > last.getDate()) {
        return `<div class="calendar-day is-empty"></div>`;
      }
      const date = new Date(base.getFullYear(), base.getMonth(), dayNumber);
      const key = date.toISOString().slice(0, 10);
      const selected = key === state.agendaDate ? "is-selected" : "";
      const isToday = key === today ? "is-today" : "";
      const appointments = appointmentsByDay[key] || [];
      const visibleAppointments = appointments.slice(0, 3);
      return `
        <button class="calendar-day ${selected} ${isToday}" type="button" data-calendar-day="${escapeAttr(key)}">
          <span>${dayNumber}</span>
          ${
            appointments.length
              ? `<div class="calendar-appointments">
                  ${visibleAppointments.map((item) => `
                    <em>${escapeHtml(formatTime(item.inicio))} · ${escapeHtml(item.paciente_nome || patientName(item.paciente_id) || "Bloqueado")} · ${escapeHtml(displayProfessional(item.profissional_id) || item.profissional_nome || "Sem profissional")}</em>
                  `).join("")}
                  ${appointments.length > 3 ? `<strong>+${appointments.length - 3}</strong>` : ""}
                </div>`
              : `<small>Livre</small>`
          }
        </button>
      `;
    }).join("");
    return `
      <div class="calendar-weekdays">
        ${["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => `<span>${day}</span>`).join("")}
      </div>
      <div class="month-calendar">${cells}</div>
    `;
  }

  function renderAgendaCard(item) {
    return `
      <article class="list-item">
        <div class="agenda-time">${escapeHtml(formatTime(item.inicio))}</div>
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(item.paciente_nome || patientName(item.paciente_id) || "Horário bloqueado")}</p>
          <p class="list-item-meta">${escapeHtml(displayProfessional(item.profissional_id) || item.profissional_nome || "")} · ${escapeHtml(formatDateTime(item.inicio))} · ${escapeHtml(item.modalidade || "")}</p>
          ${item.observacoes ? `<p class="list-item-meta">${escapeHtml(item.observacoes)}</p>` : ""}
        </div>
        <div class="status-actions">
          ${statusBadge(item.status)}
          <button class="ghost-button" type="button" data-edit-agenda="${escapeAttr(item.id)}">Editar</button>
          ${["Confirmado", "Atendido", "Faltou", "Cancelado", "Remarcado"].map((status) => `<button class="secondary-button" type="button" data-agenda-id="${escapeAttr(item.id)}" data-agenda-status="${status}">${status}</button>`).join("")}
        </div>
      </article>
    `;
  }

  async function openAppointmentForm(values = {}) {
    const modal = openModal(values.id ? "Editar agendamento" : "Novo agendamento", "Agenda interna");
    const scopedValues = {
      profissional_id: state.agendaProfessional || state.user?.profissional_id || "",
      ...values,
    };
    if (isProfessionalAgendaLocked()) scopedValues.profissional_id = state.user.profissional_id;
    const form = buildForm([{ title: "Dados do atendimento", fields: appointmentFields }], {
      inicio: toLocalDateTime(scopedValues.inicio) || `${state.agendaDate}T09:00`,
      status: "Agendado",
      ...scopedValues,
    });
    modal.body.appendChild(form);
    if (isProfessionalAgendaLocked()) {
      const professionalSelect = form.querySelector("[name='profissional_id']");
      if (professionalSelect) professionalSelect.disabled = true;
    }
    if (!values.id) addRecurrenceControls(form);
    appendFormActions(form, "Salvar agendamento", async () => {
      const data = collectForm(form);
      if (isProfessionalAgendaLocked()) data.profissional_id = state.user.profissional_id;
      if (values.id) {
        await api(`/agendamentos/${values.id}`, { method: "PUT", body: data });
        toast("Agendamento salvo.");
      } else {
        const recurrenceType = form.querySelector("#recurrenceType")?.value || "nenhuma";
        const recurrenceCount = Number(form.querySelector("#recurrenceCount")?.value || 1);
        const occurrences = buildRecurringAppointments(data, recurrenceType, recurrenceCount);
        for (const occurrence of occurrences) {
          await api("/agendamentos", { method: "POST", body: occurrence });
        }
        toast(occurrences.length > 1 ? `${occurrences.length} agendamentos criados.` : "Agendamento salvo.");
      }
      closeModal(modal.root);
      await loadAppointments();
      render();
    }, modal.root);
  }

  function addRecurrenceControls(form) {
    const section = document.createElement("section");
    section.className = "form-section";
    section.innerHTML = `
      <h3>Recorrência</h3>
      <div class="field-grid">
        <label>Frequência
          <select id="recurrenceType">
            <option value="nenhuma">Apenas este dia</option>
            <option value="diaria">Diário</option>
            <option value="semanal">Semanal</option>
            <option value="quinzenal">Quinzenal</option>
            <option value="mensal">Mensal</option>
          </select>
        </label>
        <label>Quantidade de sessões
          <input id="recurrenceCount" type="number" min="1" max="60" value="1">
        </label>
        <div class="recurrence-preview span-3" id="recurrencePreview"></div>
      </div>
    `;
    form.appendChild(section);
    const type = section.querySelector("#recurrenceType");
    const count = section.querySelector("#recurrenceCount");
    const preview = section.querySelector("#recurrencePreview");
    const startInput = form.querySelector("[name='inicio']");
    const updatePreview = () => {
      if (type.value === "nenhuma") count.value = "1";
      count.disabled = type.value === "nenhuma";
      const dates = buildRecurringDates(startInput.value, type.value, Number(count.value || 1));
      preview.innerHTML = dates.length
        ? `<strong>Datas:</strong> ${dates.slice(0, 12).map(formatDate).join(", ")}${dates.length > 12 ? "..." : ""}`
        : "Informe a data inicial para visualizar.";
    };
    type.addEventListener("change", () => {
      if (type.value !== "nenhuma" && Number(count.value || 1) < 2) count.value = "2";
      updatePreview();
    });
    count.addEventListener("input", updatePreview);
    startInput?.addEventListener("change", updatePreview);
    updatePreview();
  }

  function buildRecurringAppointments(data, type, count) {
    const dates = buildRecurringDates(data.inicio, type, count);
    const start = new Date(data.inicio);
    const end = data.fim ? new Date(data.fim) : null;
    const durationMs = end && !Number.isNaN(end.getTime()) ? end.getTime() - start.getTime() : null;
    return dates.map((dateValue) => {
      const startDate = new Date(`${dateValue}T${String(data.inicio).slice(11, 16) || "09:00"}`);
      const next = { ...data, inicio: toInputDateTime(startDate) };
      if (durationMs && durationMs > 0) {
        next.fim = toInputDateTime(new Date(startDate.getTime() + durationMs));
      }
      if (type !== "nenhuma") {
        next.observacoes = [data.observacoes, `Recorrência: ${recurrenceLabel(type)}`].filter(Boolean).join("\n");
      }
      return next;
    });
  }

  function buildRecurringDates(startValue, type, count) {
    if (!startValue) return [];
    const total = Math.max(1, Math.min(Number(count || 1), 60));
    const start = new Date(startValue);
    if (Number.isNaN(start.getTime())) return [];
    const dates = [];
    for (let index = 0; index < total; index++) {
      const date = new Date(start);
      if (type === "diaria") date.setDate(start.getDate() + index);
      if (type === "semanal") date.setDate(start.getDate() + index * 7);
      if (type === "quinzenal") date.setDate(start.getDate() + index * 14);
      if (type === "mensal") date.setMonth(start.getMonth() + index);
      dates.push(date.toISOString().slice(0, 10));
      if (type === "nenhuma") break;
    }
    return dates;
  }

  function recurrenceLabel(type) {
    return {
      diaria: "diária",
      semanal: "semanal",
      quinzenal: "quinzenal",
      mensal: "mensal",
      nenhuma: "sem recorrência",
    }[type] || type;
  }

  async function updateAppointmentStatus(id, status) {
    const item = state.agendamentos.find((agenda) => agenda.id === id);
    if (!item) return;
    try {
      const data = {
        paciente_id: item.paciente_id || "",
        profissional_id: item.profissional_id || "",
        inicio: item.inicio || "",
        fim: item.fim || "",
        status,
        modalidade: item.modalidade || "",
        tipo_atendimento: item.tipo_atendimento || "",
        observacoes: item.observacoes || "",
        valor: item.valor || "",
      };
      if (isProfessionalAgendaLocked()) data.profissional_id = state.user.profissional_id || item.profissional_id || "";
      await api(`/agendamentos/${id}`, { method: "PUT", body: data });
      toast(`Status alterado para ${status}.`);
      await loadAppointments();
      render();
    } catch (error) {
      toast(error.message, true);
    }
  }

  async function renderRecords(root) {
    await loadBaseData();
    const patient = selectedPatient();
    root.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-filters">
          <select id="recordPatientSelect"><option value="">Selecione um paciente</option>${patientOptions()}</select>
        </div>
        <div class="button-row">
          <button class="primary-button" id="newAnamneseButton" ${patient ? "" : "disabled"}>Anamnese</button>
          <button class="secondary-button" id="newEvolutionButton" ${patient ? "" : "disabled"}>Nova evolução</button>
        </div>
      </div>
      <div id="recordBody"></div>
    `;
    root.querySelector("#recordPatientSelect").value = state.selectedPatientId || "";
    root.querySelector("#recordPatientSelect").addEventListener("change", (event) => {
      state.selectedPatientId = event.target.value;
      renderRecords(root);
    });
    root.querySelector("#newAnamneseButton").addEventListener("click", () => openAnamneseForm(selectedPatient()));
    root.querySelector("#newEvolutionButton").addEventListener("click", () => openEvolutionForm(selectedPatient()));
    renderRecordBody(root.querySelector("#recordBody"), patient);
  }

  async function renderRecordBody(box, patient) {
    if (!patient) {
      box.innerHTML = `<div class="empty-state">Selecione um paciente para ver prontuário e anamnese.</div>`;
      return;
    }
    const [anamnesesRes, evolucoesRes] = await Promise.all([
      api(`/anamneses?paciente_id=${encodeURIComponent(patient.id)}`),
      api(`/evolucoes?paciente_id=${encodeURIComponent(patient.id)}`),
    ]);
    const latest = anamnesesRes.anamneses?.[0];
    box.innerHTML = `
      <div class="grid two">
        <section class="panel">
          <div class="panel-header"><h2>Anamnese</h2>${latest ? statusBadge(latest.nivel_atencao || "Registrada") : ""}</div>
          <div class="panel-body">
            ${latest ? `
              ${latest.risco_atual === "Sim" ? `<div class="risk-note">Risco atual identificado. Nível de atenção: ${escapeHtml(latest.nivel_atencao || "não informado")}.</div>` : ""}
              <p><strong>Data:</strong> ${escapeHtml(formatDate(latest.data_anamnese))}</p>
              <p><strong>Queixa principal:</strong> ${escapeHtml(latest.queixa_principal || "Não informado")}</p>
              <p><strong>Objetivos:</strong> ${escapeHtml(latest.objetivo_paciente || latest.objetivo_profissional || "Não informado")}</p>
              <button class="primary-button" id="editLatestAnamnese">Editar anamnese</button>
            ` : `<div class="empty-state">Nenhuma anamnese registrada.</div>`}
          </div>
        </section>
        <section class="panel">
          <div class="panel-header"><h2>Evoluções</h2><span class="badge">${evolucoesRes.evolucoes.length}</span></div>
          <div class="panel-body">
            ${evolucoesRes.evolucoes.length ? `<div class="list">${evolucoesRes.evolucoes.map(renderEvolutionCard).join("")}</div>` : `<div class="empty-state">Nenhuma evolução registrada.</div>`}
          </div>
        </section>
      </div>
    `;
    box.querySelector("#editLatestAnamnese")?.addEventListener("click", () => openAnamneseForm(patient, latest));
    attachEvolutionActions(box, evolucoesRes.evolucoes, patient);
  }

  function renderEvolutionCard(item) {
    return `
      <article class="list-item">
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(formatDate(item.data_sessao))} · Sessão ${escapeHtml(item.sessao_numero || "")}</p>
          <p class="list-item-meta">${escapeHtml(displayProfessional(item.profissional_id) || item.profissional_nome || "")} · ${escapeHtml(item.modalidade || "")} · Compareceu: ${escapeHtml(item.compareceu || "")}</p>
          <p>${escapeHtml(item.resumo || "")}</p>
        </div>
        <div class="button-row">
          <button class="secondary-button" type="button" data-edit-evolution="${escapeAttr(item.id)}">Alterar</button>
          <button class="danger-button" type="button" data-delete-evolution="${escapeAttr(item.id)}">Excluir</button>
        </div>
      </article>
    `;
  }

  function attachEvolutionActions(container, evolucoes, patient) {
    container.querySelectorAll("[data-edit-evolution]").forEach((button) => {
      button.addEventListener("click", () => {
        const evolution = evolucoes.find((item) => item.id === button.dataset.editEvolution);
        openEvolutionForm(patient || selectedPatient(), evolution);
      });
    });
    container.querySelectorAll("[data-delete-evolution]").forEach((button) => {
      button.addEventListener("click", () => {
        const evolution = evolucoes.find((item) => item.id === button.dataset.deleteEvolution);
        deleteEvolution(evolution);
      });
    });
  }

  async function deleteEvolution(evolution) {
    if (!evolution) return;
    if (!confirm("Excluir esta evolução do prontuário?")) return;
    try {
      await api(`/evolucoes/${evolution.id}`, { method: "DELETE" });
      toast("Evolução excluída.");
      render();
    } catch (error) {
      toast(error.message, true);
    }
  }

  async function openAnamneseForm(patient, anamnese = null) {
    if (!patient) return toast("Selecione um paciente.", true);
    const modal = openModal("Ficha de anamnese psicológica", patient.nome_completo);
    const form = buildForm(anamneseGroups, {
      paciente_id: patient.id,
      data_anamnese: new Date().toISOString().slice(0, 10),
      profissional_id: patient.profissional_responsavel,
      ...anamnese,
    });
    modal.body.appendChild(form);
    appendFormActions(form, "Salvar anamnese", async () => {
      const data = { ...collectForm(form), paciente_id: patient.id };
      await api(anamnese?.id ? `/anamneses/${anamnese.id}` : "/anamneses", { method: anamnese?.id ? "PUT" : "POST", body: data });
      toast("Anamnese salva.");
      closeModal(modal.root);
      render();
    }, modal.root);
  }

  async function openEvolutionForm(patient, evolution = null) {
    if (!patient) return toast("Selecione um paciente.", true);
    const modal = openModal("Evolução da sessão", patient.nome_completo);
    const form = buildForm([{ title: "Registro clínico", fields: evolutionFields }], {
      paciente_id: patient.id,
      data_sessao: new Date().toISOString().slice(0, 10),
      profissional_id: patient.profissional_responsavel,
      compareceu: "Sim",
      ...evolution,
    });
    modal.body.appendChild(form);
    appendFormActions(form, "Salvar evolução", async () => {
      const data = { ...collectForm(form), paciente_id: patient.id };
      await api(evolution?.id ? `/evolucoes/${evolution.id}` : "/evolucoes", { method: evolution?.id ? "PUT" : "POST", body: data });
      toast("Evolução salva.");
      closeModal(modal.root);
      render();
    }, modal.root);
  }

  async function renderFinance(root) {
    await Promise.all([loadBaseData(), loadPayments()]);
    const totalPendente = state.pagamentos.filter((item) => ["Pendente", "Atrasado"].includes(item.status)).reduce((sum, item) => sum + Number(item.valor || 0), 0);
    const totalPago = state.pagamentos.filter((item) => item.status === "Pago").reduce((sum, item) => sum + Number(item.valor || 0), 0);
    root.innerHTML = `
      <section class="panel" style="margin-bottom:16px">
        <div class="panel-header"><h2>Para que serve esta área?</h2></div>
        <div class="panel-body">
          <p>Relatórios são indicadores administrativos: volume de atendimentos, faltas, cancelamentos, faturamento e produção por profissional. Eles ajudam a gestão a acompanhar movimento da clínica sem abrir prontuários.</p>
        </div>
      </section>
      <div class="metric-grid">
        ${metric("Pagamentos registrados", state.pagamentos.length)}
        ${metric("Pago", formatMoney(totalPago))}
        ${metric("Pendente ou atrasado", formatMoney(totalPendente))}
        ${metric("Pacientes com financeiro", new Set(state.pagamentos.map((item) => item.paciente_id).filter(Boolean)).size)}
      </div>
      <section class="panel" style="margin-top:16px">
        <div class="panel-header">
          <h2>Pagamentos</h2>
          <button class="primary-button" id="newPaymentButton">Novo pagamento</button>
        </div>
        <div class="panel-body">
          ${renderPaymentsList(state.pagamentos)}
        </div>
      </section>
    `;
    root.querySelector("#newPaymentButton").addEventListener("click", () => openPaymentForm());
    root.querySelectorAll("[data-edit-payment]").forEach((button) => button.addEventListener("click", () => {
      const payment = state.pagamentos.find((item) => item.id === button.dataset.editPayment);
      if (payment) openPaymentForm(payment);
    }));
    root.querySelectorAll("[data-delete-payment]").forEach((button) => button.addEventListener("click", () => {
      const payment = state.pagamentos.find((item) => item.id === button.dataset.deletePayment);
      if (payment) deletePayment(payment);
    }));
  }

  function renderPaymentsList(items = []) {
    if (!items.length) return `<div class="empty-state">Nenhum pagamento registrado.</div>`;
    return `<div class="list">${items.map((item) => `
      <article class="list-item">
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(item.paciente_nome || patientName(item.paciente_id) || "Paciente não informado")}</p>
          <p class="list-item-meta">${escapeHtml(item.profissional_nome || displayProfessional(item.profissional_id) || "Sem profissional")} · ${escapeHtml(formatDate(item.data_sessao || item.data_pagamento))} · ${escapeHtml(item.forma_pagamento || "Forma não informada")}</p>
        </div>
        <strong>${escapeHtml(formatMoney(item.valor))}</strong>
        ${statusBadge(item.status)}
        <div class="button-row">
          <button class="secondary-button" type="button" data-edit-payment="${escapeAttr(item.id)}">Alterar</button>
          <button class="danger-button" type="button" data-delete-payment="${escapeAttr(item.id)}">Excluir</button>
        </div>
      </article>
    `).join("")}</div>`;
  }

  async function loadPayments() {
    const response = await api("/pagamentos");
    state.pagamentos = response.pagamentos || [];
  }

  async function openPaymentForm(values = {}) {
    const modal = openModal(values.id ? "Editar pagamento" : "Novo pagamento", "Financeiro interno");
    const form = buildForm([{ title: "Dados financeiros", fields: paymentFields }], {
      status: "Pendente",
      forma_pagamento: "Pix",
      data_sessao: new Date().toISOString().slice(0, 10),
      ...values,
    });
    modal.body.appendChild(form);
    appendFormActions(form, "Salvar pagamento", async () => {
      const data = collectForm(form);
      await api(values.id ? `/pagamentos/${values.id}` : "/pagamentos", { method: values.id ? "PUT" : "POST", body: data });
      toast("Pagamento salvo.");
      closeModal(modal.root);
      render();
    }, modal.root);
  }

  async function deletePayment(payment) {
    if (!payment) return;
    const patient = payment.paciente_nome || patientName(payment.paciente_id) || "paciente";
    if (!confirm(`Excluir este pagamento de ${patient} no valor de ${formatMoney(payment.valor)}?`)) return;
    try {
      await api(`/pagamentos/${payment.id}`, { method: "DELETE" });
      toast("Pagamento excluído.");
      render();
    } catch (error) {
      toast(error.message, true);
    }
  }

  async function renderProfessionals(root) {
    await loadBaseData();
    const canEditProfessionals = isAdminLikeRole();
    root.innerHTML = `
      <div class="toolbar">
        <div></div>
        <button class="primary-button" id="newProfessionalButton" ${canEditProfessionals ? "" : "disabled"}>Novo profissional</button>
      </div>
      <section class="panel">
        <div class="panel-header"><h2>Profissionais e funcionários</h2><span class="badge">${state.profissionais.length}</span></div>
        <div class="panel-body">
          ${state.profissionais.length ? `<div class="list">${state.profissionais.map(renderProfessionalCard).join("")}</div>` : `<div class="empty-state">Nenhum profissional cadastrado.</div>`}
        </div>
      </section>
    `;
    root.querySelector("#newProfessionalButton").addEventListener("click", () => openProfessionalForm());
    root.querySelectorAll("[data-professional-id]").forEach((button) => button.addEventListener("click", () => {
      openProfessionalForm(state.profissionais.find((item) => item.id === button.dataset.professionalId));
    }));
    root.querySelectorAll("[data-professional-availability]").forEach((button) => button.addEventListener("click", () => {
      openProfessionalAvailability(state.profissionais.find((item) => item.id === button.dataset.professionalAvailability));
    }));
    root.querySelectorAll("[data-delete-professional]").forEach((button) => button.addEventListener("click", () => {
      deleteProfessional(state.profissionais.find((item) => item.id === button.dataset.deleteProfessional));
    }));
  }

  function renderProfessionalCard(item) {
    return `
      <article class="list-item">
        <span class="person-avatar professional-avatar">${escapeHtml(initials(item.nome))}</span>
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(item.nome)}</p>
          <p class="list-item-meta">${escapeHtml(item.crp || "Sem CRP")} · ${escapeHtml(item.especialidade || "")} · ${escapeHtml(formatPhone(item.telefone) || "")}</p>
        </div>
        <div class="button-row">
          ${statusBadge(item.status)}
          <button class="ghost-button" type="button" data-professional-availability="${escapeAttr(item.id)}">Agenda de trabalho</button>
          <button class="secondary-button" data-professional-id="${escapeAttr(item.id)}">Editar</button>
          ${isAdminLikeRole() ? `<button class="danger-button" type="button" data-delete-professional="${escapeAttr(item.id)}">Excluir</button>` : ""}
        </div>
      </article>
    `;
  }

  async function openProfessionalForm(values = null) {
    if (!isAdminLikeRole()) {
      toast("Seu perfil não pode alterar profissionais.", true);
      return;
    }
    const modal = openModal(values ? "Editar profissional" : "Novo profissional", "Cadastro interno");
    const form = buildForm([{ title: "Dados do profissional", fields: professionalFields }], { status: "Ativo", ...values });
    modal.body.appendChild(form);
    appendFormActions(form, "Salvar profissional", async () => {
      const data = collectForm(form);
      await api(values?.id ? `/profissionais/${values.id}` : "/profissionais", { method: values?.id ? "PUT" : "POST", body: data });
      toast("Profissional salvo.");
      closeModal(modal.root);
      await loadBaseData();
      render();
    }, modal.root);
  }

  async function deleteProfessional(professional) {
    if (!professional) return;
    if (!isAdminLikeRole()) {
      toast("Seu perfil não pode excluir profissionais.", true);
      return;
    }
    const message = `Excluir o profissional "${professional.nome}"? Os pacientes, usuários e registros já existentes serão mantidos, mas ficarão sem este profissional vinculado.`;
    if (!confirm(message)) return;
    try {
      await api(`/profissionais/${professional.id}`, { method: "DELETE" });
      toast("Profissional excluído.");
      await loadBaseData();
      render();
    } catch (error) {
      toast(error.message, true);
    }
  }

  async function openProfessionalAvailability(professional) {
    if (!professional) return;
    const modal = openModal("Agenda de trabalho", professional.nome);
    const canEdit = isAdminLikeRole();
    let month = new Date().toISOString().slice(0, 7);
    const renderAvailability = async () => {
      const response = await api(`/disponibilidades?profissional_id=${encodeURIComponent(professional.id)}&mes=${encodeURIComponent(month)}`);
      const items = response.disponibilidades || [];
      modal.body.innerHTML = `
        <div class="toolbar">
          <div class="toolbar-filters">
            <input id="availabilityMonth" type="month" value="${escapeAttr(month)}">
          </div>
          <button class="primary-button" id="newAvailabilityButton" ${canEdit ? "" : "disabled"}>Adicionar horário</button>
        </div>
        ${renderAvailabilityCalendar(month, items)}
      `;
      modal.body.querySelector("#availabilityMonth").addEventListener("change", (event) => {
        month = event.target.value || month;
        renderAvailability();
      });
      modal.body.querySelector("#newAvailabilityButton").addEventListener("click", () => openAvailabilityForm(professional, null, renderAvailability, month));
      modal.body.querySelectorAll("[data-edit-availability]").forEach((button) => {
        button.addEventListener("click", () => {
          const item = items.find((availability) => availability.id === button.dataset.editAvailability);
          openAvailabilityForm(professional, item, renderAvailability, month);
        });
      });
      modal.body.querySelectorAll("[data-delete-availability]").forEach((button) => {
        button.addEventListener("click", async () => {
          if (!confirm("Excluir este horário de trabalho?")) return;
          await api(`/disponibilidades/${button.dataset.deleteAvailability}`, { method: "DELETE" });
          toast("Horário excluído.");
          renderAvailability();
        });
      });
    };
    await renderAvailability();
  }

  function renderAvailabilityCalendar(month, items) {
    const base = new Date(`${month}-01T00:00:00`);
    const first = new Date(base.getFullYear(), base.getMonth(), 1);
    const last = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    const startOffset = first.getDay();
    const totalCells = Math.ceil((startOffset + last.getDate()) / 7) * 7;
    const byDay = items.reduce((acc, item) => {
      acc[item.data] = acc[item.data] || [];
      acc[item.data].push(item);
      return acc;
    }, {});
    const cells = Array.from({ length: totalCells }, (_, index) => {
      const dayNumber = index - startOffset + 1;
      if (dayNumber < 1 || dayNumber > last.getDate()) return `<div class="calendar-day is-empty"></div>`;
      const date = `${month}-${String(dayNumber).padStart(2, "0")}`;
      const dayItems = byDay[date] || [];
      return `
        <div class="calendar-day availability-day">
          <span>${dayNumber}</span>
          ${
            dayItems.length
              ? `<div class="calendar-appointments">${dayItems.map((item) => `
                  <em>${escapeHtml(item.inicio)}-${escapeHtml(item.fim)}
                    <button type="button" data-edit-availability="${escapeAttr(item.id)}">Alterar</button>
                    <button type="button" data-delete-availability="${escapeAttr(item.id)}">Excluir</button>
                  </em>`).join("")}</div>`
              : `<small>Sem horário</small>`
          }
        </div>
      `;
    }).join("");
    return `
      <div class="calendar-weekdays">
        ${["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => `<span>${day}</span>`).join("")}
      </div>
      <div class="month-calendar">${cells}</div>
    `;
  }

  function openAvailabilityForm(professional, item, onSaved, month) {
    const modal = openModal(item ? "Alterar horário" : "Novo horário de trabalho", professional.nome);
    modal.body.innerHTML = `
      <form id="availabilityForm" class="dynamic-form">
        <div class="field-grid">
          <label>Data<input name="data" type="date" value="${escapeAttr(item?.data || `${month}-01`)}" required></label>
          <label>Início<input name="inicio" type="time" value="${escapeAttr(item?.inicio || "08:00")}" required></label>
          <label>Fim<input name="fim" type="time" value="${escapeAttr(item?.fim || "18:00")}" required></label>
          <label class="span-3">Observações<textarea name="observacoes">${escapeHtml(item?.observacoes || "")}</textarea></label>
        </div>
      </form>
    `;
    const form = modal.body.querySelector("#availabilityForm");
    appendFormActions(form, "Salvar horário", async () => {
      const data = { ...collectForm(form), profissional_id: professional.id };
      await api(item ? `/disponibilidades/${item.id}` : "/disponibilidades", { method: item ? "PUT" : "POST", body: data });
      toast("Agenda de trabalho salva.");
      closeModal(modal.root);
      onSaved();
    }, modal.root);
  }

  async function renderContracts(root) {
    await loadBaseData();
    const patient = selectedPatient();
    root.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-filters">
          <select id="contractPatientSelect"><option value="">Selecione um paciente</option>${patientOptions()}</select>
        </div>
        <button class="primary-button" id="newContractButton" ${patient ? "" : "disabled"}>Criar contrato</button>
      </div>
      <div id="contractsBody"></div>
    `;
    root.querySelector("#contractPatientSelect").value = state.selectedPatientId || "";
    root.querySelector("#contractPatientSelect").addEventListener("change", (event) => {
      state.selectedPatientId = event.target.value;
      renderContracts(root);
    });
    root.querySelector("#newContractButton").addEventListener("click", () => openContractEditor(selectedPatient()));
    renderContractsBody(root.querySelector("#contractsBody"), patient);
  }

  async function renderContractsBody(box, patient) {
    if (!patient) {
      box.innerHTML = `<div class="empty-state">Selecione um paciente para criar ou editar contratos.</div>`;
      return;
    }
    const { contratos } = await api(`/contratos?paciente_id=${encodeURIComponent(patient.id)}`);
    box.innerHTML = `
      <section class="panel">
        <div class="panel-header">
          <h2>Contratos de ${escapeHtml(patient.nome_completo)}</h2>
          <label class="secondary-button" style="display:inline-flex">Anexar contrato assinado<input data-upload-contract type="file" hidden></label>
        </div>
        <div class="panel-body">
          ${contratos.length ? `<div class="list">${contratos.map(renderContractCard).join("")}</div>` : `<div class="empty-state">Nenhum contrato salvo para este paciente.</div>`}
        </div>
      </section>
    `;
    box.querySelector("[data-upload-contract]")?.addEventListener("change", (event) => {
      if (event.target.files?.[0]) uploadDocument(patient.id, "Contrato assinado", event.target.files[0]);
    });
    box.querySelectorAll("[data-contract-id]").forEach((button) => button.addEventListener("click", () => {
      openContractEditor(patient, contratos.find((item) => item.id === button.dataset.contractId));
    }));
  }

  function renderContractCard(item) {
    return `
      <article class="list-item">
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(item.titulo)}</p>
          <p class="list-item-meta">${escapeHtml(item.status)} · Atualizado em ${escapeHtml(formatDateTime(item.updated_at))}</p>
        </div>
        <button class="secondary-button" data-contract-id="${escapeAttr(item.id)}">Abrir</button>
      </article>
    `;
  }

  function openContractEditor(patient, contract = null) {
    if (!patient) return toast("Selecione um paciente.", true);
    const professional = state.profissionais.find((item) => item.id === (patient.profissional_responsavel || contract?.profissional_id));
    const modal = openModal(contract ? "Editar contrato" : "Novo contrato", patient.nome_completo);
    modal.body.innerHTML = `
      <div class="grid two">
        <label>Título<input id="contractTitle" value="${escapeAttr(contract?.titulo || "Contrato de prestação de serviços psicológicos")}"></label>
        <label>Status<select id="contractStatus"><option>Rascunho</option><option>Pronto para assinatura</option><option>Assinado</option><option>Encerrado</option></select></label>
      </div>
      <label style="margin-top:14px">Texto do contrato
        <textarea id="contractContent" class="contract-editor"></textarea>
      </label>
      <div class="button-row" style="margin-top:14px">
        <button class="secondary-button" id="useTemplateButton">Usar modelo pré-pronto</button>
        <button class="primary-button" id="saveContractButton">Salvar contrato</button>
        <button class="secondary-button" id="printContractButton">Imprimir A4</button>
        <label class="ghost-button" style="display:inline-flex">Anexar assinado<input id="uploadSignedContract" type="file" hidden></label>
      </div>
    `;
    const content = modal.body.querySelector("#contractContent");
    const status = modal.body.querySelector("#contractStatus");
    content.value = contract?.conteudo || contractTemplate(patient, professional);
    status.value = contract?.status || "Rascunho";
    modal.body.querySelector("#useTemplateButton").addEventListener("click", () => {
      content.value = contractTemplate(patient, professional);
    });
    modal.body.querySelector("#saveContractButton").addEventListener("click", async () => {
      const payload = {
        paciente_id: patient.id,
        profissional_id: professional?.id || "",
        titulo: modal.body.querySelector("#contractTitle").value,
        status: status.value,
        conteudo: content.value,
      };
      await api(contract?.id ? `/contratos/${contract.id}` : "/contratos", { method: contract?.id ? "PUT" : "POST", body: payload });
      toast("Contrato salvo.");
      closeModal(modal.root);
      render();
    });
    modal.body.querySelector("#printContractButton").addEventListener("click", () => printContract({
      titulo: modal.body.querySelector("#contractTitle").value,
      conteudo: content.value,
      patient,
      professional,
    }));
    modal.body.querySelector("#uploadSignedContract").addEventListener("change", (event) => {
      if (event.target.files?.[0]) uploadDocument(patient.id, "Contrato assinado", event.target.files[0]);
    });
  }

  function contractTemplate(patient, professional) {
    const today = formatDate(new Date().toISOString().slice(0, 10));
    return `CONTRATO DE PRESTA??O DE SERVI?OS PSICOL?GICOS

CONTRATANTE/PACIENTE: ${patient.nome_completo || "________________________________"}, CPF ${patient.cpf || "________________"}, residente em ${fullAddress(patient) || "________________________________"}.

PROFISSIONAL RESPONSÁVEL: ${professional?.nome || "________________________________"}, CRP ${professional?.crp || "________________"}.

1. OBJETO
O presente contrato estabelece as condições para realização de atendimento psicológico, conforme modalidade, frequência, valores, formas de pagamento e responsabilidades combinadas entre as partes.

2. MODALIDADE E FREQU?NCIA
Os atendimentos poderão ocorrer de forma presencial, online ou híbrida, conforme acordo clínico e disponibilidade de agenda. A frequência inicial será definida pelo profissional responsável em conjunto com o paciente ou responsável legal.

3. VALOR E PAGAMENTO
O valor padrão da sessão será de R$ ${patient.valor_padrao_sessao || "________"}, com forma de pagamento preferencial ${patient.forma_pagamento_preferencial || "________"}. Pagamentos pendentes deverão ser regularizados diretamente com a clínica.

4. FALTAS, CANCELAMENTOS E REMARCA??ES
Cancelamentos e remarcações devem ser solicitados com antecedência. Sessões não comparecidas ou canceladas fora do prazo poderão ser cobradas conforme política interna acordada com a clínica.

5. SIGILO PROFISSIONAL
As informações clínicas serão tratadas com sigilo profissional, observadas as normas éticas da Psicologia e as hipóteses legais de quebra de sigilo, especialmente em situações de risco ao paciente ou a terceiros.

6. DOCUMENTOS E PRONTUÁRIO
A clínica manterá registros internos de cadastro, anamnese, agenda, evolução de sessões, pagamentos, documentos e anexos necessários ao acompanhamento, respeitando permissões de acesso por perfil interno.

7. ATENDIMENTO DE MENORES OU DEPENDENTES
Quando aplicável, o atendimento dependerá de autorização do responsável legal, que declara ciência das condições aqui acordadas.

8. AUTORIZA??ES
O paciente ou responsável declara ciência sobre contato por telefone, WhatsApp ou e-mail para fins administrativos, agenda, recibos e comunicações necessárias ao atendimento.

9. DISPOSI??ES FINAIS
As partes declaram ter lido e compreendido este contrato, podendo solicitar ajustes antes da assinatura.

Local e data: ______________________________, ${today}.

Paciente ou responsável: ______________________________________________

Psicólogo(a): __________________________________________________________`;
  }

  function printContract({ titulo, conteudo, patient, professional }) {
    const html = `
      <section class="print-page">
        <h1>${escapeHtml(titulo)}</h1>
        ${conteudo.split(/\n{2,}/).map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`).join("")}
        <div class="signature-grid">
          <div class="signature-line">${escapeHtml(patient.nome_completo || "Paciente ou responsável")}</div>
          <div class="signature-line">${escapeHtml(professional?.nome || "Psicólogo(a)")}</div>
        </div>
      </section>
    `;
    printHtml(html);
  }

  async function renderAttendanceProof(root) {
    await Promise.all([loadBaseData(), loadAppointments()]);
    const visibleAppointments = state.agendamentos.filter((item) => {
      if (["Psicologo", "Psicólogo"].includes(state.user?.perfil) && state.user.profissional_id) return item.profissional_id === state.user.profissional_id;
      return true;
    });
    const selectedAppointment = visibleAppointments[0] || {};
    const patient = state.pacientes.find((item) => item.id === selectedAppointment.paciente_id) || selectedPatient();
    const professional = state.profissionais.find((item) => item.id === (selectedAppointment.profissional_id || state.user?.profissional_id)) || state.profissionais[0] || {};
    root.innerHTML = `
      <section class="panel">
        <div class="panel-header">
          <div>
            <h2>Comprovante de comparecimento</h2>
            <p class="list-item-meta">Gere uma declaração editável para impressão, assinatura e carimbo.</p>
          </div>
        </div>
        <div class="panel-body">
          <form id="attendanceProofForm" class="dynamic-form">
            <div class="field-grid">
              <label class="span-2">Atendimento registrado
                <select name="agendamento_id">
                  <option value="">Selecionar manualmente</option>
                  ${visibleAppointments.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(formatDateTime(item.inicio))} · ${escapeHtml(item.paciente_nome || patientName(item.paciente_id) || "Paciente")} · ${escapeHtml(displayProfessional(item.profissional_id) || item.profissional_nome || "Profissional")}</option>`).join("")}
                </select>
              </label>
              <label>Paciente<select name="paciente_id"><option value="">Selecione</option>${patientOptions()}</select></label>
              <label>Profissional<select name="profissional_id"><option value="">Selecione</option>${professionalOptions()}</select></label>
              <label>Data<input name="data" type="date" value="${escapeAttr(String(selectedAppointment.inicio || new Date().toISOString()).slice(0, 10))}"></label>
              <label>Horário inicial<input name="hora_inicio" type="time" value="${escapeAttr(String(selectedAppointment.inicio || "09:00").slice(11, 16) || "09:00")}"></label>
              <label>Horário final<input name="hora_fim" type="time" value="${escapeAttr(String(selectedAppointment.fim || "10:00").slice(11, 16) || "10:00")}"></label>
              <label class="span-3">Texto editável<textarea name="texto">${escapeHtml(attendanceProofText(patient, professional, selectedAppointment))}</textarea></label>
            </div>
            <div class="button-row" style="margin-top:18px">
              <button class="primary-button" type="submit">Imprimir comprovante</button>
            </div>
          </form>
        </div>
      </section>
    `;
    const form = root.querySelector("#attendanceProofForm");
    form.querySelector("[name='agendamento_id']").value = selectedAppointment.id || "";
    form.querySelector("[name='paciente_id']").value = patient?.id || "";
    form.querySelector("[name='profissional_id']").value = professional?.id || "";
    form.querySelector("[name='agendamento_id']").addEventListener("change", () => {
      const selected = visibleAppointments.find((item) => item.id === form.querySelector("[name='agendamento_id']").value);
      if (!selected) return;
      const selectedPatientObj = state.pacientes.find((item) => item.id === selected.paciente_id);
      const selectedProfessionalObj = state.profissionais.find((item) => item.id === selected.profissional_id);
      form.querySelector("[name='paciente_id']").value = selected.paciente_id || "";
      form.querySelector("[name='profissional_id']").value = selected.profissional_id || "";
      form.querySelector("[name='data']").value = String(selected.inicio || "").slice(0, 10);
      form.querySelector("[name='hora_inicio']").value = String(selected.inicio || "").slice(11, 16);
      form.querySelector("[name='hora_fim']").value = String(selected.fim || "").slice(11, 16);
      form.querySelector("[name='texto']").value = attendanceProofText(selectedPatientObj, selectedProfessionalObj, selected);
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = collectForm(form);
      const patientObj = state.pacientes.find((item) => item.id === data.paciente_id);
      const professionalObj = state.profissionais.find((item) => item.id === data.profissional_id);
      printAttendanceProof(data, patientObj, professionalObj);
    });
  }

  function attendanceProofText(patient, professional, appointment = {}) {
    const patientNameValue = patient?.nome_completo || "________________________________";
    const professionalName = professional?.nome || "________________________________";
    const crp = professional?.crp || "CRP __________________";
    const date = formatDate(String(appointment.inicio || new Date().toISOString()).slice(0, 10));
    const start = String(appointment.inicio || "").slice(11, 16) || "____";
    const end = String(appointment.fim || "").slice(11, 16) || "____";
    return `Declaramos, para os devidos fins, que ${patientNameValue} compareceu a atendimento psicológico nesta clínica em ${date}, no horário das ${start} às ${end}, sob atendimento de ${professionalName}, ${crp}.`;
  }

  function printAttendanceProof(data, patient, professional) {
    const clinic = state.config || {};
    const html = `
      <section class="print-page attendance-proof-page">
        <div class="print-clinic-header">
          ${clinic.logo_data_url ? `<img src="${escapeAttr(clinic.logo_data_url)}" alt="${escapeAttr(clinic.nome_clinica || "Logo")}">` : ""}
          <div>
            <h1>${escapeHtml(clinic.nome_clinica || "Clínica")}</h1>
            <p>${escapeHtml([clinic.endereco, clinic.cidade, clinic.estado].filter(Boolean).join(" · "))}</p>
            <p>${escapeHtml([clinic.telefone, clinic.email].filter(Boolean).join(" · "))}</p>
          </div>
        </div>
        <h2>Comprovante de comparecimento</h2>
        <p>${escapeHtml(data.texto || "").replace(/\n/g, "<br>")}</p>
        <p>Data de emissão: ${escapeHtml(formatDate(new Date().toISOString().slice(0, 10)))}</p>
        <div class="signature-grid">
          <div class="signature-line">${escapeHtml(professional?.nome || "Profissional")}<br>${escapeHtml(professional?.crp || "CRP")}</div>
          <div class="signature-line">Assinatura e carimbo</div>
        </div>
      </section>
    `;
    printHtml(html);
  }

  async function renderReports(root) {
    await Promise.all([loadBaseData(), loadAppointments(), loadPayments()]);
    const atendidos = state.agendamentos.filter((item) => item.status === "Atendido").length;
    const faltas = state.agendamentos.filter((item) => item.status === "Faltou").length;
    const cancelados = state.agendamentos.filter((item) => item.status === "Cancelado").length;
    const faturamento = state.pagamentos.filter((item) => item.status === "Pago").reduce((sum, item) => sum + Number(item.valor || 0), 0);
    const pendentes = state.pagamentos.filter((item) => ["Pendente", "Atrasado"].includes(item.status)).reduce((sum, item) => sum + Number(item.valor || 0), 0);
    const porProfissional = state.profissionais.map((prof) => {
      const sessoes = state.agendamentos.filter((item) => item.profissional_id === prof.id && item.status === "Atendido").length;
      const valor = state.pagamentos.filter((item) => item.profissional_id === prof.id && item.status === "Pago").reduce((sum, item) => sum + Number(item.valor || 0), 0);
      return [prof.nome, sessoes, formatMoney(valor)];
    });
    root.innerHTML = `
      <div class="metric-grid">
        ${metric("Sessões realizadas", atendidos)}
        ${metric("Faltas", faltas)}
        ${metric("Cancelamentos", cancelados)}
        ${metric("Faturamento", formatMoney(faturamento))}
      </div>
      <div class="grid two" style="margin-top:16px">
        <section class="panel">
          <div class="panel-header"><h2>Financeiro</h2><span class="badge amber">Pendências ${formatMoney(pendentes)}</span></div>
          <div class="panel-body">${table(["Status", "Quantidade"], statusFinanceiro.map((status) => [status, state.pagamentos.filter((item) => item.status === status).length]))}</div>
        </section>
        <section class="panel">
          <div class="panel-header"><h2>Por profissional</h2></div>
          <div class="panel-body">${table(["Profissional", "Sessões atendidas", "Recebido"], porProfissional)}</div>
        </section>
      </div>
    `;
  }

  async function renderUsers(root) {
    if (!isAdminLikeRole(state.user.perfil)) {
      root.innerHTML = `<div class="empty-state">Seu perfil não pode gerenciar usuários.</div>`;
      return;
    }
    const { usuarios } = await api("/usuarios");
    root.innerHTML = `
      <section class="panel">
        <div class="panel-header"><h2>Usuários internos</h2><button class="primary-button" id="newUserButton">Novo usuário</button></div>
        <div class="panel-body">
          ${usuarios.length ? `<div class="list">${usuarios.map(renderUserCard).join("")}</div>` : `<div class="empty-state">Nenhum usuário cadastrado.</div>`}
        </div>
      </section>
    `;
    root.querySelector("#newUserButton").addEventListener("click", () => openUserForm());
    root.querySelectorAll("[data-edit-user]").forEach((button) => {
      button.addEventListener("click", () => openUserForm(usuarios.find((item) => item.id === button.dataset.editUser)));
    });
    root.querySelectorAll("[data-delete-user]").forEach((button) => {
      button.addEventListener("click", () => deleteUser(usuarios.find((item) => item.id === button.dataset.deleteUser)));
    });
  }

  function renderUserCard(item) {
    const isCurrent = item.id === state.user.id;
    return `
      <article class="list-item">
        <span class="person-avatar">${escapeHtml(initials(item.nome))}</span>
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(item.nome)}${isCurrent ? " · você" : ""}</p>
          <p class="list-item-meta">${escapeHtml(item.usuario)} · ${escapeHtml(item.email || "sem e-mail")} · ${escapeHtml(item.perfil)}</p>
        </div>
        <div class="button-row">
          ${statusBadge(item.status)}
          <button class="secondary-button" data-edit-user="${escapeAttr(item.id)}">Alterar</button>
          <button class="danger-button" data-delete-user="${escapeAttr(item.id)}" ${isCurrent ? "disabled" : ""}>Excluir</button>
        </div>
      </article>
    `;
  }

  function openUserForm(user = null) {
    const modal = openModal(user ? "Alterar usuário" : "Novo usuário", "Controle de acesso");
    modal.body.innerHTML = `
      <form id="userForm" class="dynamic-form">
        <div class="field-grid">
          <label>Nome<input name="nome" required value="${escapeAttr(user?.nome || "")}"></label>
          <label>Usuário<input name="usuario" required value="${escapeAttr(user?.usuario || "")}"></label>
          <label>E-mail<input name="email" type="email" value="${escapeAttr(user?.email || "")}"></label>
          <label>Perfil<select name="perfil"><option>Administrador</option><option>Coordenação</option><option>Administrativo</option><option>Psicólogo</option><option>Financeiro</option><option>Recepção</option></select></label>
          <label>Status<select name="status"><option>Ativo</option><option>Inativo</option></select></label>
          <label>Profissional vinculado ao usuário<select name="profissional_id"><option value="">Nenhum</option>${professionalOptions()}</select><span class="muted small">Use principalmente para perfil Psicólogo. É isso que limita a agenda, pacientes, prontuários, contratos e comprovantes ao profissional correto.</span></label>
          <label class="span-3">${user ? "Nova senha (opcional)" : "Senha inicial"}<input name="senha" value="${user ? "" : "clinica123"}" placeholder="${user ? "Deixe vazio para manter a senha atual" : ""}"></label>
        </div>
      </form>
    `;
    const form = modal.body.querySelector("#userForm");
    form.querySelector("[name='perfil']").value = user?.perfil || "Recepção";
    form.querySelector("[name='status']").value = user?.status || "Ativo";
    form.querySelector("[name='profissional_id']").value = user?.profissional_id || "";
    appendFormActions(form, user ? "Salvar alterações" : "Criar usuário", async () => {
      await api(user ? `/usuarios/${user.id}` : "/usuarios", { method: user ? "PUT" : "POST", body: collectForm(form) });
      toast(user ? "Usuário alterado." : "Usuário criado.");
      closeModal(modal.root);
      render();
    }, modal.root);
  }

  async function deleteUser(user) {
    if (!user) return;
    if (user.id === state.user.id) {
      toast("Você não pode excluir o próprio usuário logado.", true);
      return;
    }
    if (!confirm(`Excluir o usuário "${user.nome}"? Esta ação remove o acesso dele ao sistema.`)) return;
    try {
      await api(`/usuarios/${user.id}`, { method: "DELETE" });
      toast("Usuário excluído.");
      render();
    } catch (error) {
      toast(error.message, true);
    }
  }

  function openMyPasswordModal() {
    const modal = openModal("Minha senha", "Alterar senha de acesso");
    modal.body.innerHTML = `
      <form id="topPasswordForm" class="dynamic-form">
        <div class="field-grid">
          <label>Senha atual<input name="senha_atual" type="password" autocomplete="current-password" required></label>
          <label>Nova senha<input name="nova_senha" type="password" autocomplete="new-password" minlength="6" required></label>
          <label>Confirmar nova senha<input name="confirmar_senha" type="password" autocomplete="new-password" minlength="6" required></label>
        </div>
      </form>
    `;
    const form = modal.body.querySelector("#topPasswordForm");
    appendFormActions(form, "Alterar senha", async () => {
      const data = collectForm(form);
      if (data.nova_senha !== data.confirmar_senha) {
        throw new Error("A confirmação da nova senha não confere.");
      }
      await api("/minha_senha", { method: "PUT", body: data });
      toast("Senha alterada com sucesso.");
      closeModal(modal.root);
    }, modal.root);
  }

  async function renderSettings(root) {
    const [health] = await Promise.all([
      api("/health", { auth: false }),
      loadClinicConfig(true),
    ]);
    const config = state.config || {};
    const canEdit = isAdminLikeRole();
    root.innerHTML = `
      <div class="grid two">
        <section class="panel">
          <div class="panel-header">
            <div>
              <h2>Informações da clínica</h2>
              <p class="list-item-meta">Esses dados aparecem no sistema e podem ser usados em contratos e impressões.</p>
            </div>
          </div>
          <div class="panel-body">
            <form id="clinicConfigForm" class="dynamic-form">
              <div class="clinic-logo-editor">
                <div class="clinic-logo-preview" id="clinicLogoPreview">
                  ${config.logo_data_url ? `<img src="${escapeAttr(config.logo_data_url)}" alt="${escapeAttr(config.nome_clinica || "Logo")}">` : `<span>${escapeHtml(initials(config.nome_clinica || "ClínicaPsi"))}</span>`}
                </div>
                <div class="button-row">
                  <label class="secondary-button" style="display:inline-flex">Escolher logo<input id="clinicLogoInput" type="file" accept="image/*" hidden ${canEdit ? "" : "disabled"}></label>
                  <button class="ghost-button" type="button" id="removeClinicLogo" ${canEdit ? "" : "disabled"}>Remover logo</button>
                </div>
              </div>
              <div class="field-grid" style="margin-top:18px">
                <label>Nome da clínica<input name="nome_clinica" value="${escapeAttr(config.nome_clinica || "ClínicaPsi")}" required ${canEdit ? "" : "disabled"}></label>
                <label>Subtítulo<input name="subtitulo" value="${escapeAttr(config.subtitulo || "Gestão interna de pacientes")}" ${canEdit ? "" : "disabled"}></label>
                <label>CNPJ<input name="cnpj" value="${escapeAttr(config.cnpj || "")}" ${canEdit ? "" : "disabled"}></label>
                <label>Telefone<input name="telefone" value="${escapeAttr(config.telefone || "")}" ${canEdit ? "" : "disabled"}></label>
                <label>WhatsApp<input name="whatsapp" value="${escapeAttr(config.whatsapp || "")}" ${canEdit ? "" : "disabled"}></label>
                <label>E-mail<input name="email" type="email" value="${escapeAttr(config.email || "")}" ${canEdit ? "" : "disabled"}></label>
                <label class="span-2">Endereço<input name="endereco" value="${escapeAttr(config.endereco || "")}" ${canEdit ? "" : "disabled"}></label>
                <label>Cidade<input name="cidade" value="${escapeAttr(config.cidade || "")}" ${canEdit ? "" : "disabled"}></label>
                <label>Estado<input name="estado" value="${escapeAttr(config.estado || "")}" ${canEdit ? "" : "disabled"}></label>
                <label>Site<input name="site" value="${escapeAttr(config.site || "")}" ${canEdit ? "" : "disabled"}></label>
                <label class="span-3">Observações<textarea name="observacoes" ${canEdit ? "" : "disabled"}>${escapeHtml(config.observacoes || "")}</textarea></label>
              </div>
              <input type="hidden" name="logo_data_url" value="${escapeAttr(config.logo_data_url || "")}">
              <div class="button-row" style="margin-top:18px">
                <button class="primary-button" type="submit" ${canEdit ? "" : "disabled"}>Salvar informações</button>
              </div>
            </form>
          </div>
        </section>
        <section class="panel">
          <div class="panel-header"><h2>Banco de dados externo</h2></div>
          <div class="panel-body">
            <p>O sistema usa SQLite em arquivo separado da interface. Para migrar depois, a API concentra todas as operações de dados.</p>
            <p><strong>Arquivo atual:</strong> ${escapeHtml(health.db)}</p>
            <p class="muted">Defina a variável CLINIC_DB_PATH para apontar o banco para outro local de rede ou servidor.</p>
          </div>
        </section>
      </div>
      <section class="panel" style="margin-top:16px">
        <div class="panel-header">
          <div>
            <h2>Minha senha</h2>
            <p class="list-item-meta">Cada usuário pode alterar a própria senha quando necessário.</p>
          </div>
        </div>
        <div class="panel-body">
          <form id="myPasswordForm" class="dynamic-form">
            <div class="field-grid">
              <label>Senha atual<input name="senha_atual" type="password" autocomplete="current-password" required></label>
              <label>Nova senha<input name="nova_senha" type="password" autocomplete="new-password" minlength="6" required></label>
              <label>Confirmar nova senha<input name="confirmar_senha" type="password" autocomplete="new-password" minlength="6" required></label>
            </div>
            <div class="button-row" style="margin-top:18px">
              <button class="primary-button" type="submit">Alterar minha senha</button>
            </div>
          </form>
        </div>
      </section>
      <section class="panel" style="margin-top:16px">
        <div class="panel-header"><h2>Permissões recomendadas</h2></div>
        <div class="panel-body">
          ${table(["Perfil", "Acesso principal"], [
            ["Administrador", "Acesso total"],
            ["Coordenação", "Acesso total"],
            ["Administrativo", "Acesso total, exceto pagamentos do paciente"],
            ["Financeiro", "Acesso total"],
            ["Psicólogo", "Agenda própria, pacientes próprios, prontuários, contratos e comprovantes próprios"],
            ["Recepção", "Agenda, status dos atendimentos e cadastro básico de pacientes"],
          ])}
        </div>
      </section>
    `;
    const form = root.querySelector("#clinicConfigForm");
    applyInputMasks(form);
    const logoInput = root.querySelector("#clinicLogoInput");
    const logoHidden = form.querySelector("[name='logo_data_url']");
    const preview = root.querySelector("#clinicLogoPreview");
    logoInput?.addEventListener("change", async () => {
      const file = logoInput.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast("Escolha um arquivo de imagem.", true);
        return;
      }
      const dataUrl = await fileToDataUrl(file);
      logoHidden.value = dataUrl;
      preview.innerHTML = `<img src="${escapeAttr(dataUrl)}" alt="Logo da clínica">`;
    });
    root.querySelector("#removeClinicLogo")?.addEventListener("click", () => {
      logoHidden.value = "";
      preview.innerHTML = `<span>${escapeHtml(initials(form.querySelector("[name='nome_clinica']").value || "ClínicaPsi"))}</span>`;
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const data = collectForm(form);
        const response = await api("/configuracoes", { method: "PUT", body: data });
        state.config = response.configuracoes || data;
        applyClinicConfig();
        toast("Informações da clínica salvas.");
      } catch (error) {
        toast(error.message, true);
      }
    });
    root.querySelector("#myPasswordForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const passwordForm = event.currentTarget;
      const data = collectForm(passwordForm);
      if (data.nova_senha !== data.confirmar_senha) {
        toast("A confirmação da nova senha não confere.", true);
        return;
      }
      try {
        await api("/minha_senha", { method: "PUT", body: data });
        passwordForm.reset();
        toast("Senha alterada com sucesso.");
      } catch (error) {
        toast(error.message, true);
      }
    });
  }

  async function uploadDocument(patientId, type, file) {
    try {
      const base64 = await fileToBase64(file);
      await api("/documentos", {
        method: "POST",
        body: {
          paciente_id: patientId,
          tipo: type,
          titulo: `${type} · ${file.name}`,
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          base64,
        },
      });
      toast("Documento anexado.");
      render();
    } catch (error) {
      toast(error.message, true);
    }
  }

  function renderDocumentsList(documentos) {
    if (!documentos?.length) return `<div class="empty-state">Nenhum documento anexado.</div>`;
    return `<div class="list">${documentos.map((item) => `
      <article class="list-item">
        <div class="list-item-main">
          <p class="list-item-title">${escapeHtml(item.titulo)}</p>
          <p class="list-item-meta">${escapeHtml(item.tipo)} · ${escapeHtml(formatFileSize(item.tamanho))} · ${escapeHtml(formatDateTime(item.created_at))}</p>
        </div>
        <a class="secondary-button" href="${escapeAttr(item.caminho)}" target="_blank" rel="noreferrer">Abrir</a>
      </article>
    `).join("")}</div>`;
  }

  function printIntakeForm(patient) {
    const patientFields = [
      ["Nome completo", patient.nome_completo],
      ["Nome social", patient.nome_social],
      ["CPF", patient.cpf],
      ["RG", patient.rg],
      ["Data de nascimento", formatDate(patient.data_nascimento)],
      ["Telefone", patient.telefone_principal || patient.whatsapp],
      ["E-mail", patient.email],
      ["Endereço", fullAddress(patient)],
      ["Responsável legal", patient.responsavel_nome],
      ["Telefone do responsável", patient.responsavel_telefone],
    ];
    const sections = [
      ["Motivo da procura", ["Queixa principal", "Desde quando ocorre", "Fatores que pioram", "Fatores que melhoram", "Impacto na rotina"]],
      ["Histórico do problema", ["Como iniciou", "Atendimento anterior", "Diagnóstico prévio", "Uso de medicação", "Internação", "Observações"]],
      ["Saúde geral", ["Doenças", "Medicamentos", "Sono", "Alimentação", "Uso de álcool/tabaco/outras substâncias", "Atividade física"]],
      ["Histórico familiar", ["Com quem mora", "Relação familiar", "Rede de apoio", "Histórico familiar de transtornos", "Conflitos relevantes"]],
      ["Vida social, escolar ou profissional", ["Trabalho/escola", "Relacionamentos", "Rotina", "Dificuldades atuais", "Eventos recentes importantes"]],
      ["Aspectos emocionais", ["Humor", "Ansiedade", "Medos", "Irritabilidade", "Choro", "Autoestima", "Concentração", "Comportamentos de risco"]],
      ["Risco e proteção", ["Ideação suicida", "Automutilação", "Violência", "Situação de risco", "Fatores de proteção", "Conduta tomada"]],
      ["Objetivos do atendimento", ["Objetivo do paciente", "Objetivo terapêutico inicial", "Frequência sugerida", "Encaminhamentos"]],
    ];
    const html = `
      <section class="print-page">
        <h1>Ficha cadastral e anamnese psicológica</h1>
        <p>Documento para preenchimento do paciente ou responsável. Após assinatura, anexar ao cadastro do paciente no sistema.</p>
        <h2>Identificação</h2>
        <div class="print-fields">
          ${patientFields.map(([label, value]) => `<div class="print-field">${escapeHtml(label)}: ${escapeHtml(value || "")}</div>`).join("")}
        </div>
        ${sections.slice(0, 4).map(printBlankSection).join("")}
      </section>
      <section class="print-page">
        <h1>Ficha de anamnese psicológica</h1>
        ${sections.slice(4).map(printBlankSection).join("")}
        <h2>Termos e autorizações</h2>
        <div class="print-fields">
          ${["Termo de consentimento", "Atendimento online", "Responsável legal", "Contato por WhatsApp", "Emissão de recibo", "Política de privacidade"].map((label) => `<div class="print-field">${label}: ( ) Sim  ( ) Não</div>`).join("")}
        </div>
        <div class="signature-grid">
          <div class="signature-line">Paciente ou responsável</div>
          <div class="signature-line">Psicólogo(a)</div>
        </div>
      </section>
    `;
    printHtml(html);
  }

  function printBlankSection([title, labels]) {
    return `
      <h2>${escapeHtml(title)}</h2>
      <div class="print-fields">
        ${labels.map((label) => `<div class="print-field ${label.length > 24 ? "full" : ""}">${escapeHtml(label)}:</div>`).join("")}
      </div>
    `;
  }

  function printHtml(html) {
    const root = document.getElementById("printRoot");
    root.innerHTML = html;
    setTimeout(() => window.print(), 60);
  }

  function openModal(title, eyebrow = "") {
    const template = document.getElementById("modalTemplate");
    const root = template.content.firstElementChild.cloneNode(true);
    root.querySelector(".modal-title").textContent = title;
    root.querySelector(".modal-eyebrow").textContent = eyebrow;
    root.querySelector(".modal-close").addEventListener("click", () => closeModal(root));
    root.querySelector(".modal-card").addEventListener("click", (event) => event.stopPropagation());
    document.body.appendChild(root);
    return { root, body: root.querySelector(".modal-body") };
  }

  function closeModal(root) {
    root.remove();
  }

  function appendFormActions(form, label, onSave, modalRoot) {
    const actions = document.createElement("div");
    actions.className = "button-row";
    actions.style.marginTop = "18px";
    actions.innerHTML = `<button class="primary-button" type="submit">${escapeHtml(label)}</button><button class="ghost-button" type="button">Cancelar</button>`;
    form.appendChild(actions);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await onSave();
      } catch (error) {
        toast(error.message, true);
      }
    });
    actions.querySelector(".ghost-button").addEventListener("click", () => closeModal(modalRoot));
  }

  function selectedPatient() {
    return state.pacientes.find((patient) => patient.id === state.selectedPatientId) || null;
  }

  function patientName(id) {
    return state.pacientes.find((patient) => patient.id === id)?.nome_completo || "";
  }

  function displayProfessional(id) {
    return state.profissionais.find((item) => item.id === id)?.nome || "";
  }

  function professionalOptions() {
    return state.profissionais.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.nome)}${item.crp ? ` · ${escapeHtml(item.crp)}` : ""}</option>`).join("");
  }

  function patientOptions() {
    return state.pacientes.map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.nome_completo)}</option>`).join("");
  }

  function statusBadge(status = "") {
    const normalized = normalize(status);
    let color = "";
    if (["atendido", "pago", "ativo", "assinada", "assinado"].some((item) => normalized.includes(item))) color = "green";
    if (["pendente", "agendado", "confirmado", "avaliacao"].some((item) => normalized.includes(item))) color = "blue";
    if (["faltou", "atrasado", "remarcado", "bloqueado"].some((item) => normalized.includes(item))) color = "amber";
    if (["cancelado", "alto", "inativo", "suspenso", "abandono"].some((item) => normalized.includes(item))) color = "red";
    if (["moderado", "rascunho"].some((item) => normalized.includes(item))) color = "purple";
    return `<span class="badge ${color}">${escapeHtml(status || "Sem status")}</span>`;
  }

  function whatsappButton(patient) {
    const phone = whatsappPhone(patient);
    if (!phone) return `<button class="whatsapp-button" type="button" disabled>WhatsApp</button>`;
    return `<button class="whatsapp-button" type="button" data-action="open-whatsapp">WhatsApp</button>`;
  }

  function openWhatsApp(patient) {
    const phone = whatsappPhone(patient);
    if (!phone) {
      toast("Este paciente não tem WhatsApp ou telefone cadastrado.", true);
      return;
    }
    const message = encodeURIComponent(`Olá, ${patient.nome_social || patient.nome_completo || ""}.`);
    const appUrl = `whatsapp://send?phone=${phone}&text=${message}`;
    const webUrl = `https://wa.me/${phone}?text=${message}`;
    let appOpened = false;
    const markOpened = () => {
      appOpened = true;
    };
    window.addEventListener("blur", markOpened, { once: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) markOpened();
    }, { once: true });
    window.location.href = appUrl;
    setTimeout(() => {
      if (!appOpened) window.open(webUrl, "_blank", "noopener");
    }, 1100);
  }

  function whatsappPhone(patient) {
    const raw = onlyDigits(patient.whatsapp || patient.telefone_principal || "");
    if (!raw) return "";
    let digits = raw.replace(/^0+/, "");
    if (digits.startsWith("55") && digits.length >= 12) return digits;
    if (digits.length === 10 || digits.length === 11) return `55${digits}`;
    return digits;
  }

  function summaryRow(label, value, extra = "") {
    return `<div class="summary-row ${extra}"><small>${escapeHtml(label)}</small><span>${escapeHtml(value || "Não informado")}</span></div>`;
  }

  function table(headers, rows) {
    return `
      <div class="table-wrap">
        <table>
          <thead><tr>${headers.map((item) => `<th>${escapeHtml(item)}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell ?? "")}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    `;
  }

  function fullAddress(patient) {
    return [patient.endereco_completo, patient.numero, patient.complemento, patient.bairro, patient.cidade, patient.estado, formatCep(patient.cep)]
      .filter(Boolean)
      .join(", ");
  }

  function onlyDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function formatCpf(value) {
    const digits = onlyDigits(value).slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }

  function formatCnpj(value) {
    const digits = onlyDigits(value).slice(0, 14);
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  }

  function formatCpfCnpj(value) {
    return onlyDigits(value).length > 11 ? formatCnpj(value) : formatCpf(value);
  }

  function formatRg(value) {
    const clean = String(value || "").toUpperCase().replace(/[^0-9X]/g, "").slice(0, 9);
    if (clean.length <= 2) return clean;
    if (clean.length <= 5) return `${clean.slice(0, 2)}.${clean.slice(2)}`;
    if (clean.length <= 8) return `${clean.slice(0, 2)}.${clean.slice(2, 5)}.${clean.slice(5)}`;
    return `${clean.slice(0, 2)}.${clean.slice(2, 5)}.${clean.slice(5, 8)}-${clean.slice(8)}`;
  }

  function formatCep(value) {
    const digits = onlyDigits(value).slice(0, 8);
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }

  function formatPhone(value) {
    let digits = onlyDigits(value).slice(0, 13);
    if (digits.startsWith("55") && digits.length > 11) {
      const local = digits.slice(2, 13);
      return local ? `+55 ${formatPhone(local)}` : "+55";
    }
    digits = digits.slice(0, 11);
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("pt-BR");
  }

  function formatDateTime(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  }

  function formatTime(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }

  function monthName(value) {
    const date = new Date(`${String(value || new Date().toISOString().slice(0, 10)).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  }

  function formatMoney(value) {
    return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatFileSize(size) {
    const bytes = Number(size || 0);
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function toLocalDateTime(value) {
    if (!value) return "";
    return String(value).slice(0, 16);
  }

  function toInputDateTime(date) {
    const pad = (number) => String(number).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function calculateAge(dateValue) {
    const birth = new Date(`${dateValue}T00:00:00`);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age -= 1;
    return age;
  }

  function normalize(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function initials(value) {
    const parts = String(value || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "--";
    return (parts[0][0] + (parts[1]?.[0] || parts[0][1] || "")).toUpperCase();
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    })[char]);
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }

  function errorState(message) {
    return `<div class="empty-state">${escapeHtml(message)}</div>`;
  }

  function toast(message, isError = false) {
    const host = document.getElementById("toastHost");
    const item = document.createElement("div");
    item.className = `toast ${isError ? "error" : ""}`;
    item.textContent = message;
    host.appendChild(item);
    setTimeout(() => item.remove(), 4200);
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",", 2)[1] || "");
      reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
      reader.readAsDataURL(file);
    });
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
      reader.readAsDataURL(file);
    });
  }
})();

