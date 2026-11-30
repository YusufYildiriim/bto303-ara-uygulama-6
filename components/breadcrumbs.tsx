'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, HardDrive, Folder } from 'lucide-react';
import { BreadcrumbStep } from '@/lib/types/database';

interface BreadcrumbsProps {
  steps: BreadcrumbStep[];
}

export function Breadcrumbs({ steps }: BreadcrumbsProps) {
  return (
    <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 py-1 overflow-x-auto select-none">
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        const href = step.id ? `/folder/${step.id}` : '/drive';

        return (
          <React.Fragment key={step.id || 'root'}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />}
            {isLast ? (
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                {step.name}
              </span>
            ) : (
              <Link
                href={href}
                className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors flex items-center gap-1 truncate max-w-[140px]"
              >
                {idx === 0 && <HardDrive className="w-3.5 h-3.5" />}
                <span>{step.name}</span>
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
