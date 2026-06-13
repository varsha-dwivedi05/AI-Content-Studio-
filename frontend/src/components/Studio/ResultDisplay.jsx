import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowDownTrayIcon, 
  ShareIcon,
  DocumentTextIcon,
  PhotoIcon,
  VideoCameraIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { generate } from '../../utils/api';
import { downloadFile } from '../../utils/helpers';
import toast from 'react-hot-toast';

const ResultDisplay = ({ result, mediaType, onDownload, onShare }) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showFullscreen, setShowFullscreen] = useState(false);

  useEffect(() => {
    if (mediaType === 'text' && result) {
      fetchTextContent();
    }
  }, [result]);

  const fetchTextContent = async () => {
    if (!result) return;

    setLoading(true);
    try {
      const filename = result.split('/').pop();
      const response = await generate.getContent(filename);
      setContent(response.data.content);
    } catch (error) {
      console.error('Error fetching text content:', error);
      toast.error('Failed to load text preview');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!result) return;
    await onDownload(result);
  };

  const handleShare = () => {
    onShare(result);
  };

  if (!result) return null;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card-premium overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600/20 to-pink-600/20 p-4 border-b border-white/10">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              {mediaType === 'text' && (
                <>
                  <DocumentTextIcon className="h-6 w-6 text-blue-400" />
                  <h3 className="font-semibold text-white">Generated Text</h3>
                </>
              )}
              {mediaType === 'image' && (
                <>
                  <PhotoIcon className="h-6 w-6 text-green-400" />
                  <h3 className="font-semibold text-white">Generated Image</h3>
                </>
              )}
              {mediaType === 'video' && (
                <>
                  <VideoCameraIcon className="h-6 w-6 text-purple-400" />
                  <h3 className="font-semibold text-white">Generated Video</h3>
                </>
              )}
            </div>

            <div className="flex space-x-2">
              <button
                onClick={handleShare}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                title="Share"
              >
                <ShareIcon className="h-5 w-5 text-gray-400" />
              </button>
              <button
                onClick={handleDownload}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                title="Download"
              >
                <ArrowDownTrayIcon className="h-5 w-5 text-gray-400" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {mediaType === 'image' && (
            <div className="rounded-xl overflow-hidden bg-dark-300">
              <img 
                src={`http://localhost:8000${result}`} 
                alt="Generated" 
                className="w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => setShowFullscreen(true)}
              />
            </div>
          )}

          {mediaType === 'video' && (
            <div className="bg-dark-300 rounded-xl p-8 text-center">
              <VideoCameraIcon className="h-16 w-16 mx-auto text-purple-400 mb-4" />
              <p className="text-gray-300 text-lg mb-2">Video Generated Successfully!</p>
              <p className="text-sm text-gray-500">Click download to save your video</p>
            </div>
          )}

          {mediaType === 'text' && (
            <div className="bg-dark-300 rounded-xl p-4 max-h-96 overflow-y-auto">
              {loading ? (
                <div className="flex justify-center items-center py-8">
                  <div className="loader" />
                </div>
              ) : (
                <pre className="text-gray-300 whitespace-pre-wrap font-sans text-sm">
                  {content || 'No content available'}
                </pre>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Fullscreen Modal for Images */}
      {showFullscreen && mediaType === 'image' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setShowFullscreen(false)}
        >
          <button
            onClick={() => setShowFullscreen(false)}
            className="absolute top-4 right-4 p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
          >
            <XMarkIcon className="h-6 w-6 text-white" />
          </button>
          <motion.img
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            src={`http://localhost:8000${result}`}
            alt="Generated"
            className="max-w-full max-h-full rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </motion.div>
      )}
    </>
  );
};

export default ResultDisplay;