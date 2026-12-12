import React from 'react';

const DROPLETS = [
  { left: '8%', delay: '0s', duration: '14s', size: 4 },
  { left: '16%', delay: '3s', duration: '17s', size: 3 },
  { left: '24%', delay: '7s', duration: '15s', size: 5 },
  { left: '34%', delay: '2s', duration: '19s', size: 3 },
  { left: '43%', delay: '5s', duration: '16s', size: 4 },
  { left: '54%', delay: '1s', duration: '18s', size: 3 },
  { left: '63%', delay: '6s', duration: '14s', size: 5 },
  { left: '72%', delay: '4s', duration: '20s', size: 4 },
  { left: '81%', delay: '8s', duration: '15s', size: 3 },
  { left: '90%', delay: '2.5s', duration: '16s', size: 4 },
];

export function OceanBackdrop({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <div className="aq-ocean-layer" aria-hidden="true">
      <div className="aq-ocean-caustic" />
      <div className="aq-ocean-particles">
        {DROPLETS.map((d, idx) => (
          <span
            key={idx}
            className="aq-droplet"
            style={{
              left: d.left,
              width: d.size,
              height: d.size * 1.45,
              animationDelay: d.delay,
              animationDuration: d.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
}
