import React from 'react';

export type ProcessorModuleId = 'control' | 'imem' | 'registers' | 'alu' | 'dmem' | 'nextpc';

interface ProcessorModuleIconProps {
  module: ProcessorModuleId;
  className?: string;
}

const moduleArtwork: Record<ProcessorModuleId, React.ReactNode> = {
  control: (
    <>
      <rect x="14" y="13" width="36" height="38" fill="#e9a74b" />
      <rect x="18" y="17" width="28" height="30" fill="#fff4d8" />
      <rect x="23" y="22" width="18" height="6" fill="#d8795b" />
      <rect x="23" y="33" width="7" height="8" fill="#148f88" />
      <rect x="34" y="33" width="7" height="8" fill="#7d8ca8" />
      <path d="M28 28v5m8-5v5" stroke="#252b49" strokeWidth="2" />
    </>
  ),
  imem: (
    <>
      <rect x="12" y="14" width="40" height="16" fill="#697b9b" />
      <rect x="16" y="18" width="32" height="8" fill="#d9e3ea" />
      <rect x="12" y="34" width="40" height="16" fill="#52627f" />
      <rect x="16" y="38" width="32" height="8" fill="#b9d1d6" />
      <path d="M23 18v8m8-8v8m8-8v8m-16 12v8m8-8v8m8-8v8" stroke="#252b49" strokeWidth="2" />
    </>
  ),
  registers: (
    <>
      <rect x="12" y="12" width="40" height="40" fill="#148f88" />
      <rect x="17" y="17" width="9" height="9" fill="#fff4d8" />
      <rect x="29" y="17" width="9" height="9" fill="#d7a250" />
      <rect x="41" y="17" width="6" height="9" fill="#fff4d8" />
      <rect x="17" y="29" width="9" height="9" fill="#d7a250" />
      <rect x="29" y="29" width="9" height="9" fill="#fff4d8" />
      <rect x="41" y="29" width="6" height="9" fill="#d7a250" />
      <rect x="17" y="41" width="9" height="6" fill="#fff4d8" />
      <rect x="29" y="41" width="9" height="6" fill="#d7a250" />
      <rect x="41" y="41" width="6" height="6" fill="#fff4d8" />
    </>
  ),
  alu: (
    <>
      <path d="M32 10 51 20v24L32 54 13 44V20z" fill="#e9a74b" />
      <path d="M32 16 45 23v17l-13 8-13-8V23z" fill="#fff4d8" />
      <path d="M26 27h12m-6-6v18" stroke="#148f88" strokeWidth="3" />
      <path d="M20 17v-4m8 1V9m8 4V9m8 8v-4" stroke="#252b49" strokeWidth="2" />
    </>
  ),
  dmem: (
    <>
      <rect x="13" y="13" width="38" height="38" fill="#8b78a8" />
      <rect x="18" y="18" width="28" height="28" fill="#f3e8d0" />
      <path d="M18 27h28M18 36h28M27 18v28M37 18v28" stroke="#8b78a8" strokeWidth="2" />
      <rect x="23" y="22" width="4" height="3" fill="#e9a74b" />
      <rect x="32" y="30" width="4" height="3" fill="#148f88" />
      <rect x="23" y="39" width="4" height="3" fill="#d8795b" />
    </>
  ),
  nextpc: (
    <>
      <rect x="12" y="17" width="40" height="31" fill="#697b9b" />
      <rect x="17" y="22" width="30" height="21" fill="#fff4d8" />
      <path d="M21 32h17m-6-7 7 7-7 7" fill="none" stroke="#148f88" strokeWidth="3" strokeLinejoin="miter" />
      <rect x="22" y="11" width="5" height="6" fill="#252b49" />
      <rect x="37" y="11" width="5" height="6" fill="#252b49" />
      <rect x="22" y="48" width="5" height="6" fill="#252b49" />
      <rect x="37" y="48" width="5" height="6" fill="#252b49" />
    </>
  ),
};

export const ProcessorModuleIcon: React.FC<ProcessorModuleIconProps> = ({ module, className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    className={className}
    role="img"
    aria-hidden="true"
    shapeRendering="crispEdges"
  >
    <path d="M14 13h36v38H14z" transform="translate(2 3)" fill="rgba(37,43,73,.14)" />
    <path d="M14 13h36v38H14z" fill="#252b49" />
    {moduleArtwork[module]}
    <path d="M14 13h36v38H14z" fill="none" stroke="#252b49" strokeWidth="2" />
  </svg>
);
