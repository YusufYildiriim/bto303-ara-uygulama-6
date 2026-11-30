'use client';

import React, { createContext, useContext, useState } from 'react';

interface DriveUIContextType {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedFilter: string;
  setSelectedFilter: (f: string) => void;
  viewMode: 'grid' | 'list';
  setViewMode: (v: 'grid' | 'list') => void;
  toggleViewMode: () => void;
}

const DriveUIContext = createContext<DriveUIContextType>({
  searchQuery: '',
  setSearchQuery: () => {},
  selectedFilter: 'all',
  setSelectedFilter: () => {},
  viewMode: 'grid',
  setViewMode: () => {},
  toggleViewMode: () => {},
});

export function DriveUIProvider({ children }: { children: React.ReactNode }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const toggleViewMode = () => {
    setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'));
  };

  return (
    <DriveUIContext.Provider
      value={{
        searchQuery,
        setSearchQuery,
        selectedFilter,
        setSelectedFilter,
        viewMode,
        setViewMode,
        toggleViewMode,
      }}
    >
      {children}
    </DriveUIContext.Provider>
  );
}

export function useDriveUI() {
  return useContext(DriveUIContext);
}
