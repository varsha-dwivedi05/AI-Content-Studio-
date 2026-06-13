import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { 
  FiHome, 
  FiStar, 
  FiClock, 
  FiSettings, 
  FiChevronDown, 
  FiChevronRight,
  FiPlus,
  FiZap,
  FiImage,
  FiVideo,
  FiFileText
} from 'react-icons/fi';

const Sidebar = () => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    templates: true,
    recent: true,
  });

  const templates = [
    { id: 1, name: 'Blog Post', icon: FiFileText, color: 'blue' },
    { id: 2, name: 'Social Media', icon: FiImage, color: 'green' },
    { id: 3, name: 'Video Script', icon: FiVideo, color: 'purple' },
  ];

  const recentPrompts = [
    { id: 1, text: 'Write a story about...', type: 'text' },
    { id: 2, text: 'A serene landscape with...', type: 'image' },
    { id: 3, text: 'Cinematic shot of...', type: 'video' },
  ];

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const menuItems = [
    { path: '/studio', icon: FiHome, label: 'Studio' },
    { path: '/favorites', icon: FiStar, label: 'Favorites' },
    { path: '/history', icon: FiClock, label: 'History' },
    { path: '/settings', icon: FiSettings, label: 'Settings' },
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 280 }}
      transition={{ duration: 0.3 }}
      className="relative h-full glass border-r border-white/10 overflow-hidden"
    >
      <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">
        <div className="p-4">
          {/* New Generation Button */}
          <Link to="/studio/new">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full mb-6 p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl text-white font-medium flex items-center justify-center space-x-2 hover:shadow-lg hover:shadow-purple-500/25 transition-all"
            >
              <FiPlus className="w-5 h-5" />
              {!collapsed && <span>New Generation</span>}
            </motion.button>
          </Link>

          {/* Main Navigation */}
          <nav className="space-y-1 mb-6">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path}>
                  <motion.div
                    whileHover={{ x: 4 }}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                      isActive 
                        ? 'bg-gradient-to-r from-blue-500/20 to-purple-600/20 text-white border border-white/10' 
                        : 'text-white/50 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    {!collapsed && <span>{item.label}</span>}
                  </motion.div>
                </Link>
              );
            })}
          </nav>

          {!collapsed && (
            <>
              {/* Templates Section */}
              <div className="mb-6">
                <button
                  onClick={() => toggleSection('templates')}
                  className="flex items-center justify-between w-full px-3 py-2 text-white/50 hover:text-white"
                >
                  <span className="text-sm font-medium">Templates</span>
                  {expandedSections.templates ? (
                    <FiChevronDown className="w-4 h-4" />
                  ) : (
                    <FiChevronRight className="w-4 h-4" />
                  )}
                </button>

                <AnimatePresence>
                  {expandedSections.templates && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      {templates.map((template) => (
                        <motion.div
                          key={template.id}
                          whileHover={{ x: 4 }}
                          className="flex items-center space-x-3 px-3 py-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg cursor-pointer"
                        >
                          <template.icon className={`w-4 h-4 text-${template.color}-400`} />
                          <span className="text-sm">{template.name}</span>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Recent Prompts */}
              <div>
                <button
                  onClick={() => toggleSection('recent')}
                  className="flex items-center justify-between w-full px-3 py-2 text-white/50 hover:text-white"
                >
                  <span className="text-sm font-medium">Recent Prompts</span>
                  {expandedSections.recent ? (
                    <FiChevronDown className="w-4 h-4" />
                  ) : (
                    <FiChevronRight className="w-4 h-4" />
                  )}
                </button>

                <AnimatePresence>
                  {expandedSections.recent && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      {recentPrompts.map((prompt) => (
                        <motion.div
                          key={prompt.id}
                          whileHover={{ x: 4 }}
                          className="flex items-center space-x-3 px-3 py-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg cursor-pointer"
                        >
                          {prompt.type === 'text' && <FiFileText className="w-4 h-4 text-blue-400" />}
                          {prompt.type === 'image' && <FiImage className="w-4 h-4 text-green-400" />}
                          {prompt.type === 'video' && <FiVideo className="w-4 h-4 text-purple-400" />}
                          <span className="text-sm truncate">{prompt.text}</span>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute bottom-4 right-4 p-2 text-white/50 hover:text-white bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
      >
        {collapsed ? <FiChevronRight /> : <FiChevronLeft />}
      </button>
    </motion.aside>
  );
};

export default Sidebar;