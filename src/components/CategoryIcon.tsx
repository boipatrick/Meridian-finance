import {
  ArrowLeftRight,
  Briefcase,
  Building2,
  Bus,
  Coins,
  Film,
  Gift,
  HandHeart,
  Heart,
  Home,
  PiggyBank,
  Receipt,
  Repeat,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';

interface CategoryIconProps {
  icon: string;
  size?: number;
  className?: string;
}

export function CategoryIcon({ icon, size = 18, className = '' }: CategoryIconProps) {
  switch (icon) {
    case 'bus':
      return <Bus size={size} className={className} aria-hidden="true" />;
    case 'repeat':
      return <Repeat size={size} className={className} aria-hidden="true" />;
    case 'smartphone':
      return <Smartphone size={size} className={className} aria-hidden="true" />;
    case 'zap':
      return <Zap size={size} className={className} aria-hidden="true" />;
    case 'shopping-cart':
      return <ShoppingCart size={size} className={className} aria-hidden="true" />;
    case 'heart':
      return <Heart size={size} className={className} aria-hidden="true" />;
    case 'film':
      return <Film size={size} className={className} aria-hidden="true" />;
    case 'piggy-bank':
      return <PiggyBank size={size} className={className} aria-hidden="true" />;
    case 'hand-heart':
      return <HandHeart size={size} className={className} aria-hidden="true" />;
    case 'receipt':
      return <Receipt size={size} className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase size={size} className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles size={size} className={className} aria-hidden="true" />;
    case 'gift':
      return <Gift size={size} className={className} aria-hidden="true" />;
    case 'building':
      return <Building2 size={size} className={className} aria-hidden="true" />;
    case 'home':
      return <Home size={size} className={className} aria-hidden="true" />;
    case 'coins':
      return <Coins size={size} className={className} aria-hidden="true" />;
    case 'transfer':
      return <ArrowLeftRight size={size} className={className} aria-hidden="true" />;
    default:
      return <Tag size={size} className={className} aria-hidden="true" />;
  }
}
