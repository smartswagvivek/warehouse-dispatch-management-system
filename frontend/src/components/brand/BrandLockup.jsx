import React from 'react';
import { cn } from '@/lib/utils';
import warehouseLogo from '@/assets/warehouse-logo.svg';

const BrandLockup = ({ compact = false, className = '', subtitle = true }) => {
  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <img src={warehouseLogo} alt="SwiftDispatch logo" className="h-8 w-8 rounded-lg" />
        <span className="text-base font-bold tracking-tight text-white">SwiftDispatch</span>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <img src={warehouseLogo} alt="SwiftDispatch logo" className="h-10 w-10 rounded-xl" />
      <div>
        <h1 className="text-lg font-bold tracking-tight text-white">SwiftDispatch</h1>
        {subtitle ? <p className="text-xs text-slate-400">Dispatch System</p> : null}
      </div>
    </div>
  );
};

export default BrandLockup;
