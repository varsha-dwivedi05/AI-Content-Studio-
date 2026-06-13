import React from 'react';
import { motion } from 'framer-motion';
import { DocumentTextIcon, PhotoIcon, VideoCameraIcon } from '@heroicons/react/24/outline';

const MediaTypeSelector = ({ selected, onSelect }) => {
  const types = [
    { id: 'text', label: 'Text', icon: DocumentTextIcon, color: 'blue' },
    { id: 'image', label: 'Image', icon: PhotoIcon, color: 'green' },
    { id: 'video', label: 'Video', icon: VideoCameraIcon, color: 'purple' },
  ];

  return (
    <div className="grid grid-cols-3 gap-4">
      {types.map((type) => {
        const Icon = type.icon;
        return (
          <motion.button
            key={type.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect(type.id)}
            className={`p-4 rounded-xl transition-all ${
              selected === type.id
                ? `bg-gradient-to-r from-${type.color}-500 to-${type.color}-600 text-white`
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            <Icon className="h-6 w-6 mx-auto mb-2" />
            <span>{type.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
};

export default MediaTypeSelector;