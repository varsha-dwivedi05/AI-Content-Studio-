import React from 'react';
import { motion } from 'framer-motion';
import Tilt from 'react-parallax-tilt';

const Card = ({ 
  children, 
  className = '',
  hover = true,
  gradient = false,
  tilt = false,
  onClick,
  glow = false,
  ...props 
}) => {
  const baseClasses = `glass-card p-6 transition-all duration-300 ${className}`;
  const hoverClasses = hover ? 'card-hover' : '';
  const gradientClasses = gradient ? 'gradient-border' : '';
  const glowClasses = glow ? 'glow-effect' : '';

  const cardContent = (
    <div
      className={`${baseClasses} ${hoverClasses} ${glowClasses}`}
      onClick={onClick}
      {...props}
    >
      {gradient ? <div className="h-full w-full">{children}</div> : children}
    </div>
  );

  if (tilt) {
    return (
      <Tilt
        tiltMaxAngleX={5}
        tiltMaxAngleY={5}
        perspective={1000}
        scale={1.02}
        transitionSpeed={1500}
        className="tilt-card"
      >
        <div className="tilt-card-content">
          {cardContent}
        </div>
      </Tilt>
    );
  }

  if (hover) {
    return (
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        {cardContent}
      </motion.div>
    );
  }

  return cardContent;
};

export default Card;