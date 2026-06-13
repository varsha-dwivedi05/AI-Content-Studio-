import React from 'react';
import { motion } from 'framer-motion';
import { Circles, ThreeDots, Oval, Bars } from 'react-loader-spinner';

const Loader = ({ 
  type = 'circles', 
  size = 'md',
  color = '#0ea5e9',
  text = '',
  fullScreen = false,
  progress = 0
}) => {
  const sizes = {
    sm: { height: 30, width: 30 },
    md: { height: 50, width: 50 },
    lg: { height: 80, width: 80 },
    xl: { height: 120, width: 120 },
  };

  const getLoader = () => {
    switch(type) {
      case 'dots':
        return <ThreeDots {...sizes[size]} color={color} />;
      case 'circles':
        return <Circles {...sizes[size]} color={color} />;
      case 'oval':
        return <Oval {...sizes[size]} color={color} secondaryColor={color + '40'} />;
      case 'bars':
        return <Bars {...sizes[size]} color={color} />;
      case 'progress':
        return (
          <div className="relative w-64 h-2 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="absolute h-full bg-gradient-to-r from-primary-500 to-pink-500 rounded-full"
            />
          </div>
        );
      default:
        return <Circles {...sizes[size]} color={color} />;
    }
  };

  const content = (
    <div className="flex flex-col items-center justify-center gap-4">
      {getLoader()}
      {text && (
        <motion.p
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-gray-400 text-sm"
        >
          {text}
        </motion.p>
      )}
      {progress > 0 && progress < 100 && type !== 'progress' && (
        <p className="text-primary-400 text-sm">{progress}%</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-dark-500/90 backdrop-blur-sm flex items-center justify-center z-[100]"
      >
        {content}
      </motion.div>
    );
  }

  return content;
};

export default Loader;