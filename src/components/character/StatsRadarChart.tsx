'use client';

import React from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import type { CharacterStats } from '@/types';

interface StatsRadarChartProps {
  stats: CharacterStats;
  height?: number;
}

export function StatsRadarChart({ stats, height = 240 }: StatsRadarChartProps) {
  const data = [
    { subject: 'Tech/Kod', value: stats.tech, fullMark: 10 },
    { subject: 'Art/UI', value: stats.art, fullMark: 10 },
    { subject: 'Design', value: stats.design, fullMark: 10 },
    { subject: 'Audio', value: stats.audio, fullMark: 10 },
    { subject: 'Komunikacja', value: stats.communication, fullMark: 10 },
    { subject: 'Organizacja', value: stats.organization, fullMark: 10 },
  ];

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
          <PolarGrid stroke="#1e293b" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'var(--font-jetbrains-mono)' }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 10]}
            tick={false}
            axisLine={false}
          />
          <Radar
            name="Statystyki"
            dataKey="value"
            stroke="#38bdf8"
            strokeWidth={2}
            fill="#38bdf8"
            fillOpacity={0.22}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
