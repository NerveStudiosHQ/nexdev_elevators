import { useState } from 'react';

const MOCK_ELEVATOR = {
  id: '1',
  name: 'Los Santos Tower',
  currentFloor: 1,
  floors: [
    { id: 1, label: 'Ground Floor', locked: false, current: true },
    { id: 2, label: 'Parking Garage', locked: false, current: false },
    { id: 3, label: 'Offices', locked: false, current: false },
    { id: 4, label: 'Executive Suite', locked: true, current: false },
    { id: 5, label: 'Rooftop', locked: false, current: false },
  ],
};

const MOCK_ADMIN_DATA = [
  {
    name: 'Los Santos Tower',
    jobRequired: null,
    floors: [
      { label: 'Ground Floor', coords: { x: -1091.6, y: -808.9, z: 19.27 }, heading: 220.0, jobRequired: null },
      { label: 'Rooftop', coords: { x: -1085.7, y: -816.9, z: 34.33 }, heading: 219.16, jobRequired: null },
    ],
  },
  {
    name: 'Maze Bank',
    jobRequired: { name: 'police', minGrade: 0 },
    floors: [
      { label: 'Lobby', coords: { x: -75.22, y: -818.12, z: 31.54 }, heading: 0.0, jobRequired: null },
      { label: 'Offices', coords: { x: -75.22, y: -818.12, z: 41.54 }, heading: 0.0, jobRequired: null },
      { label: 'Executive Suite', coords: { x: -75.22, y: -818.12, z: 51.54 }, heading: 0.0, jobRequired: { name: 'police', minGrade: 3 } },
    ],
  },
];

export default function DevPanel() {
  const [collapsed, setCollapsed] = useState(false);

  const fire = (action: string, data: unknown) => {
    window.dispatchEvent(
      new MessageEvent('message', { data: { action, data } }),
    );
  };

  return (
    <div
      className="fixed bottom-4 right-4 z-[999] flex flex-col gap-2"
      style={{
        background: '#141416',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '12px',
        padding: collapsed ? '8px 12px' : '14px 16px',
        minWidth: '180px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
      }}
    >
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="text-[11px] font-semibold text-ox-subtle cursor-pointer text-left"
      >
        {collapsed ? '+ Dev Tools' : '— Dev Tools'}
      </button>

      {!collapsed && (
        <div className="flex flex-col gap-1.5">
          <DevBtn label="Open Elevator" onClick={() => fire('openElevator', MOCK_ELEVATOR)} />
          <DevBtn label="Open Admin Panel" onClick={() => fire('openAdmin', MOCK_ADMIN_DATA)} />
          <DevBtn
            label="Simulate Grab Coords"
            onClick={() =>
              fire('adminCoordsResult', {
                x: -1091.0 + Math.random() * 20,
                y: -808.0 + Math.random() * 20,
                z: 19.0 + Math.random() * 30,
                heading: Math.random() * 360,
              })
            }
          />
        </div>
      )}
    </div>
  );
}

function DevBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="text-[12px] font-medium px-3 py-2 rounded-ox cursor-pointer transition-all duration-150"
      style={{ background: '#fafafa', color: '#09090b', border: 'none' }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = '#e4e4e7'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = '#fafafa'; }}
    >
      {label}
    </button>
  );
}
