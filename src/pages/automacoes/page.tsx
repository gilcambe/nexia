import { lazy } from 'react';

export const Automacoes = () => {
  return (
    <div className=\"p-6 max-w-4xl mx-auto\">
      <h1 className=\"text-2xl font-bold mb-6\">Status das Automações</h1>
      <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">
        {[
          { id: 'rotina', name: 'Rotina Diária' },
          { id: 'pluggy', name: 'Meu Pluggy' },
          { id: 'notificacao', name: 'Captura Notificação' },
          { id: 'cotacoes', name: 'Cotações' },
          { id: 'email', name: 'E-mail Diário' },
          { id: 'robos', name: 'Robôs no Pregão' }
        ].map((item) => (
          <div key={item.id} className=\"p-4 bg-surface rounded-lg border border-muted shadow-sm\">
            <div className=\"flex justify-between items-center\">
              <span className=\"font-medium\">{item.name}</span>
              <div className=\"w-3 h-3 rounded-full bg-yellow-500\" title=\"Atenção\"></div>
            </div>
            <p className=\"text-sm text-muted mt-2\">Rodou há 2 h</p>
            <button className=\"mt-4 text-xs bg-primary text-white px-3 py-1 rounded\">Rodar agora</button>
          </div>
        ))}
      </div>
    </div>
  );
};
