import React from 'react';

import { PanelShell, SimpleRow } from './ProfileFormControls';
import type { SimplePanelRow } from './profile.types';

interface SimpleListPanelProps {
  title: string;
  rows: readonly SimplePanelRow[];
}

const SimpleListPanel: React.FC<SimpleListPanelProps> = ({ title, rows }) => {
  return (
    <PanelShell title={title}>
      <div className="space-y-4">
        {rows.map((item) => (
          <SimpleRow
            key={`${item.title}-${item.detail}`}
            title={item.title}
            detail={item.detail}
            status={item.status}
          />
        ))}
      </div>
    </PanelShell>
  );
};

export default SimpleListPanel;
