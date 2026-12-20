'use strict';
/**
 * Kernex Finance, fase 15 (lado do usuário): aba Ajuda, LGPD e limite de leituras por plano.
 * - Mensagens usuário↔administração em prumo_users/{uid}/mensagens.
 * - Exportar e apagar MEUS dados (só do próprio uid; nunca de outra pessoa).
 * - Autorizar o suporte por um prazo (acesso excepcional), sempre registrado em auditoria.
 * - Limite de leituras de documento/print por mês.
 * - Automático: histórico de saúde das automações.
 */

const COLECOES = ['prumo_users', 'prumo_mensagens', 'prumo_documentos', 'prumo_auditoria', 'prumo_captura', 'config_automatico'];

module.exports = { COLECOES };
