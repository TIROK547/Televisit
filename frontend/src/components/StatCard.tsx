'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  color?: 'blue' | 'teal' | 'purple' | 'orange' | 'red' | 'green' | 'amber';
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  color = 'blue',
  onClick,
}) => {
  const colorClasses = {
    blue: {
      bg: 'from-blue-500 to-blue-600',
      iconBg: 'bg-blue-100',
      iconText: 'text-blue-600',
      trendBg: 'bg-blue-50',
      trendText: 'text-blue-700',
    },
    teal: {
      bg: 'from-teal-500 to-teal-600',
      iconBg: 'bg-teal-100',
      iconText: 'text-teal-600',
      trendBg: 'bg-teal-50',
      trendText: 'text-teal-700',
    },
    purple: {
      bg: 'from-purple-500 to-purple-600',
      iconBg: 'bg-purple-100',
      iconText: 'text-purple-600',
      trendBg: 'bg-purple-50',
      trendText: 'text-purple-700',
    },
    orange: {
      bg: 'from-orange-500 to-orange-600',
      iconBg: 'bg-orange-100',
      iconText: 'text-orange-600',
      trendBg: 'bg-orange-50',
      trendText: 'text-orange-700',
    },
    red: {
      bg: 'from-red-500 to-red-600',
      iconBg: 'bg-red-100',
      iconText: 'text-red-600',
      trendBg: 'bg-red-50',
      trendText: 'text-red-700',
    },
    green: {
      bg: 'from-green-500 to-green-600',
      iconBg: 'bg-green-100',
      iconText: 'text-green-600',
      trendBg: 'bg-green-50',
      trendText: 'text-green-700',
    },
    amber: {
      bg: 'from-amber-500 to-amber-600',
      iconBg: 'bg-amber-100',
      iconText: 'text-amber-600',
      trendBg: 'bg-amber-50',
      trendText: 'text-amber-700',
    },
  };

  const colors = colorClasses[color];

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      } group`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`${colors.iconBg} p-3 rounded-xl`}>
          <Icon className={`h-6 w-6 ${colors.iconText}`} />
        </div>
        {trend && (
          <div className={`${colors.trendBg} px-3 py-1 rounded-full`}>
            <span className={`text-xs font-semibold ${colors.trendText}`}>
              {trend.isPositive ? '↑' : '↓'} {trend.value}
            </span>
          </div>
        )}
      </div>

      <div>
        <p className="text-sm text-gray-600 font-medium mb-1">{title}</p>
        <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>
    </div>
  );
};

export default StatCard;
