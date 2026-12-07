import React from 'react';
import {
  Layers,
  TrendingUp,
  RotateCcw,
  RotateCw,
  Briefcase,
  Wallet,
  Calculator,
  Bookmark,
  Moon,
  Sun,
  RefreshCw,
  Search,
  X,
  Clock,
  Download,
  PlusCircle,
  Upload,
  UploadCloud,
  Edit2,
  Trash2,
  Sliders,
  Target,
  Compass,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  BarChart2,
  Newspaper,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Info,
  HelpCircle
} from 'lucide-react';

const ICON_MAP = {
  layers: Layers,
  'trending-up': TrendingUp,
  'rotate-ccw': RotateCcw,
  'rotate-cw': RotateCw,
  briefcase: Briefcase,
  wallet: Wallet,
  calculator: Calculator,
  bookmark: Bookmark,
  moon: Moon,
  sun: Sun,
  'refresh-cw': RefreshCw,
  search: Search,
  x: X,
  clock: Clock,
  download: Download,
  'plus-circle': PlusCircle,
  upload: Upload,
  'upload-cloud': UploadCloud,
  'edit-2': Edit2,
  'trash-2': Trash2,
  sliders: Sliders,
  target: Target,
  compass: Compass,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  'chevron-up': ChevronUp,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  'bar-chart-2': BarChart2,
  newspaper: Newspaper,
  'external-link': ExternalLink,
  'check-circle-2': CheckCircle2,
  'alert-circle': AlertCircle,
  info: Info
};

export function Icon({ name, size = 16, className = '', color, style = {}, strokeWidth = 2, fill = 'none', ...props }) {
  const Component = ICON_MAP[name.toLowerCase()] || HelpCircle;

  return (
    <Component
      size={size}
      className={className}
      color={color}
      strokeWidth={strokeWidth}
      fill={fill}
      style={style}
      {...props}
    />
  );
}

export default Icon;
