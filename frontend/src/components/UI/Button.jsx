import React from 'react';
import { motion } from 'framer-motion';

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  size = 'md',
  disabled = false,
  loading = false,
  icon: Icon,
  className = '',
  animate = true,
  ...props 
}) => {
  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3',
    lg: 'px-8 py-4 text-lg',
  };

  const getVariantClass = () => {
    switch(variant) {
      case 'primary':
        return 'btn-primary';
      case 'secondary':
        return 'btn-secondary';
      case 'outline':
        return 'btn-outline';
      case 'ghost':
        return 'bg-transparent hover:bg-white/10 text-white';
      case 'danger':
        return 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30';
      default:
        return 'btn-primary';
    }
  };

  const buttonContent = (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        ${getVariantClass()}
        ${sizes[size]}
        ${disabled || loading ? 'opacity-50 cursor-not-allowed' : ''}
        ${className}
        flex items-center justify-center gap-2 font-semibold rounded-xl
        transition-all duration-300 relative overflow-hidden group
      `}
      {...props}
    >
      {/* Ripple effect container */}
      <span className="absolute inset-0 overflow-hidden">
        <span className="ripple absolute inset-0" />
      </span>

      {loading ? (
        <>
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <span>Processing...</span>
        </>
      ) : (
        <>
          {Icon && <Icon className={`${size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}`} />}
          {children}
        </>
      )}
    </button>
  );

  if (animate) {
    return (
      <motion.div
        whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
        whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        {buttonContent}
      </motion.div>
    );
  }

  return buttonContent;
};

export default Button;