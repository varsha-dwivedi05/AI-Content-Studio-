import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  SparklesIcon, 
  ClockIcon, 
  HeartIcon as HeartOutline,
  Cog6ToothIcon,
  MicrophoneIcon,
  StopIcon,
  ArrowDownTrayIcon,
  ShareIcon,
  TrashIcon,
  DocumentTextIcon,
  PhotoIcon,
  VideoCameraIcon,
  PlusCircleIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { auth, generate, history as historyApi } from '../utils/api';
import { downloadFile, generateConfetti } from '../utils/helpers';
import Button from '../components/UI/Button';
import Card from '../components/UI/Card';
import Loader from '../components/UI/Loader';
import ResultDisplay from '../components/Studio/ResultDisplay';

const Studio = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [mediaType, setMediaType] = useState('text');
  const [prompt, setPrompt] = useState('');
  const [parameters, setParameters] = useState({
    temperature: 0.7,
    max_tokens: 500,
    style: 'realistic',
    resolution: '1024x1024'
  });
  const [results, setResults] = useState([]); // ← Store MULTIPLE results
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();
  
  const navigate = useNavigate();
  const promptRef = useRef(null);

  useEffect(() => {
    if (transcript) {
      setPrompt(transcript);
    }
  }, [transcript]);

  useEffect(() => {
    checkAuth();
    fetchHistory();
    fetchFavorites();
  }, []);

  useEffect(() => {
    let timer;
    if (generating && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(countdown - 1);
        setProgress(((10 - (countdown - 1)) / 10) * 100);
      }, 1000);
    } else if (countdown === 0 && generating) {
      setProgress(100);
    }
    return () => clearTimeout(timer);
  }, [generating, countdown]);

  const checkAuth = async () => {
    try {
      const response = await auth.verifyToken();
      setUser(response.data);
    } catch (error) {
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await historyApi.getRecent(20);
      setHistory(response.data);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const fetchFavorites = async () => {
    try {
      const response = await historyApi.getFavorites();
      setFavorites(response.data.map(f => f.id));
    } catch (error) {
      console.error('Error fetching favorites:', error);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a prompt');
      promptRef.current?.focus();
      return;
    }

    setGenerating(true);
    setCountdown(10);
    setProgress(0);

    try {
      const response = await generate.create({
        prompt,
        media_type: mediaType,
        parameters
      });

      // ADD NEW RESULT TO THE LIST (PRESERVES OLD ONES)
      const newResult = {
        id: Date.now(),
        url: response.data.result_url,
        mediaType: mediaType,
        prompt: prompt,
        timestamp: new Date().toLocaleTimeString()
      };
      
      setResults(prev => [newResult, ...prev]); // ← Newest at top
      
      if (mediaType === 'text') {
        toast.success('Text generated successfully!');
      } else if (mediaType === 'image') {
        toast.success('Image created successfully!');
        generateConfetti();
      } else if (mediaType === 'video') {
        toast.success(' Video generated successfully!');
      }
      
      fetchHistory();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Generation failed');
    } finally {
      setGenerating(false);
      setCountdown(0);
      setProgress(100);
    }
  };

  const handleDownload = async (fileUrl) => {
    if (!fileUrl) return;
    try {
      const filename = fileUrl.split('/').pop();
      const blob = await generate.download(filename);
      downloadFile(blob, filename);
      toast.success('📥 Download started!');
    } catch (error) {
      toast.error('Download failed');
    }
  };

  const handleVoiceInput = () => {
    if (listening) {
      SpeechRecognition.stopListening();
      resetTranscript();
      toast.success('🎤 Voice input stopped');
    } else {
      resetTranscript();
      SpeechRecognition.startListening({ continuous: true });
      toast.success('🎤 Listening... Speak your prompt');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const handleShare = (item) => {
    if (item?.result_url) {
      navigator.clipboard.writeText(`http://localhost:8000${item.result_url}`);
      toast.success('Link copied to clipboard!');
    } else {
      toast.success('Share feature coming soon!');
    }
  };

  const toggleFavorite = async (id) => {
    try {
      await historyApi.toggleFavorite(id);
      if (favorites.includes(id)) {
        setFavorites(favorites.filter(f => f !== id));
        toast.success('Removed from favorites');
      } else {
        setFavorites([...favorites, id]);
        toast.success('Added to favorites ❤️');
      }
    } catch (error) {
      toast.error('Failed to update favorite');
    }
  };

  const deleteHistoryItem = async (id) => {
    if (window.confirm('Delete this item?')) {
      try {
        await historyApi.delete(id);
        setHistory(history.filter(item => item.id !== id));
        toast.success('Deleted successfully');
      } catch (error) {
        toast.error('Failed to delete');
      }
    }
  };

  const clearAllResults = () => {
    if (window.confirm('Clear all generated results?')) {
      setResults([]);
      toast.success('All results cleared');
    }
  };

  if (loading) {
    return <Loader fullScreen text="Loading your creative studio..." type="circles" />;
  }

  return (
    <div className="min-h-screen bg-dark-500 pt-20 pb-10">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 right-20 w-96 h-96 bg-primary-500/10 rounded-full filter blur-3xl animate-blob" />
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-pink-500/10 rounded-full filter blur-3xl animate-blob animation-delay-2000" />
      </div>

      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed top-0 left-0 right-0 z-50 bg-dark-500/80 backdrop-blur-lg border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/')}
                className="flex items-center space-x-2 group"
              >
                <motion.div whileHover={{ rotate: 180 }}>
                  <SparklesIcon className="h-8 w-8 text-primary-500" />
                </motion.div>
                <span className="text-xl font-bold gradient-text">AI Studio</span>
              </button>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className={`p-2 rounded-lg transition-all ${
                  showSettings ? 'bg-primary-500/20 text-primary-400' : 'hover:bg-white/10 text-gray-400'
                }`}
              >
                <Cog6ToothIcon className="h-5 w-5" />
              </button>

              <button
                onClick={() => setShowHistory(!showHistory)}
                className={`p-2 rounded-lg transition-all ${
                  showHistory ? 'bg-primary-500/20 text-primary-400' : 'hover:bg-white/10 text-gray-400'
                }`}
              >
                <ClockIcon className="h-5 w-5" />
              </button>

              <div className="flex items-center space-x-2 px-3 py-1 bg-white/5 rounded-full">
                <div className="w-6 h-6 rounded-full bg-gradient-to-r from-primary-500 to-pink-500 flex items-center justify-center text-xs">
                  {user?.username?.[0]?.toUpperCase()}
                </div>
                <span className="text-sm text-gray-300 hidden sm:block">
                  {user?.username}
                </span>
              </div>

              <Button variant="ghost" size="sm" onClick={handleLogout}>
                Exit
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="fixed right-4 top-20 w-80 glass-card-premium p-6 z-40"
          >
            <h3 className="font-semibold text-white mb-4">Settings</h3>
            
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">
                Temperature: {parameters.temperature}
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={parameters.temperature}
                onChange={(e) => setParameters({
                  ...parameters,
                  temperature: parseFloat(e.target.value)
                })}
                className="w-full accent-primary-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Precise</span>
                <span>Creative</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">
                Max Length: {parameters.max_tokens}
              </label>
              <input
                type="range"
                min="100"
                max="2000"
                step="50"
                value={parameters.max_tokens}
                onChange={(e) => setParameters({
                  ...parameters,
                  max_tokens: parseInt(e.target.value)
                })}
                className="w-full accent-primary-500"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">
                Style
              </label>
              <select
                value={parameters.style}
                onChange={(e) => setParameters({
                  ...parameters,
                  style: e.target.value
                })}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-primary-500"
              >
                <option value="realistic">Realistic</option>
                <option value="artistic">Artistic</option>
                <option value="cartoon">Cartoon</option>
                <option value="anime">Anime</option>
                <option value="cinematic">Cinematic</option>
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`grid ${showHistory ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'} gap-8 transition-all duration-500`}>
          <div className={showHistory ? 'lg:col-span-2' : 'lg:col-span-3'}>
            {/* Media Type Buttons */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <button
                onClick={() => {
                  console.log(" Text clicked");
                  setMediaType('text');
                }}
                className={`p-4 rounded-xl transition-all duration-300 flex flex-col items-center ${
                  mediaType === 'text'
                    ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                    : 'bg-dark-300 text-gray-400 hover:bg-dark-200'
                }`}
              >
                <DocumentTextIcon className="h-6 w-6 mb-2" />
                <span className="text-sm font-medium">Text</span>
              </button>
              
              <button
                onClick={() => {
                  console.log("Image clicked");
                  setMediaType('image');
                }}
                className={`p-4 rounded-xl transition-all duration-300 flex flex-col items-center ${
                  mediaType === 'image'
                    ? 'bg-green-600 text-white shadow-lg shadow-green-600/30'
                    : 'bg-dark-300 text-gray-400 hover:bg-dark-200'
                }`}
              >
                <PhotoIcon className="h-6 w-6 mb-2" />
                <span className="text-sm font-medium">Image</span>
              </button>
              
              <button
                onClick={() => {
                  console.log("Video clicked");
                  setMediaType('video');
                }}
                className={`p-4 rounded-xl transition-all duration-300 flex flex-col items-center ${
                  mediaType === 'video'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                    : 'bg-dark-300 text-gray-400 hover:bg-dark-200'
                }`}
              >
                <VideoCameraIcon className="h-6 w-6 mb-2" />
                <span className="text-sm font-medium">Video</span>
              </button>
            </div>

            {/* Prompt Input */}
            <Card className="p-6">
              <div className="relative">
                <textarea
                  ref={promptRef}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                    mediaType === 'text' 
                      ? "Write a story, article, or code..." 
                      : mediaType === 'image'
                      ? "Describe the image you want to create..."
                      : "Describe the video you want to create..."
                  }
                  rows={4}
                  className="input-field w-full resize-none pr-20"
                  disabled={generating}
                />
                
                {browserSupportsSpeechRecognition && (
                  <button
                    onClick={handleVoiceInput}
                    className={`absolute right-3 bottom-3 p-2 rounded-lg transition-all ${
                      listening 
                        ? 'bg-red-500/20 text-red-400 animate-pulse' 
                        : 'bg-white/10 text-gray-400 hover:bg-white/20'
                    }`}
                  >
                    {listening ? '🔴' : '🎤'}
                  </button>
                )}
              </div>

              {listening && (
                <div className="mt-2 flex items-center gap-2 text-sm text-green-400">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span>🎤 Listening... Speak your prompt</span>
                </div>
              )}

              {/* Edit/Clear Buttons - NOW WITHOUT CLEARING RESULTS */}
              <div className="flex justify-between items-center mt-3">
                <div className="flex gap-2">
                  <button
                   onClick={() => {
                      promptRef.current?.focus();
                      toast.success('Edit your prompt');
                    }}
                    className="px-3 py-1.5 text-xs bg-white/10 hover:bg-white/20 rounded-lg transition"
                  >
                     Edit
                  </button>
                  <button
                    onClick={() => {
                      setPrompt('');
                      promptRef.current?.focus();
                      toast.success(' Prompt cleared');
                    }}
                    className="px-3 py-1.5 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition"
                  >
                     Clear
                  </button>
                </div>
                
              </div>

              {/* Quick Templates */}
              <div className="mt-3">
                <p className="text-xs text-gray-500 mb-2">✨ Try these quick prompts:</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setPrompt("A beautiful sunset over mountains with pink clouds")}
                    className="text-xs px-2 py-1 bg-white/5 hover:bg-white/10 rounded-full transition"
                  >
                     Sunset
                  </button>
                  <button
                    onClick={() => setPrompt("Ocean waves crashing on a sandy beach at golden hour")}
                    className="text-xs px-2 py-1 bg-white/5 hover:bg-white/10 rounded-full transition"
                  >
                    Ocean
                  </button>
                  <button
                    onClick={() => setPrompt("A futuristic city with flying cars and neon lights at night")}
                    className="text-xs px-2 py-1 bg-white/5 hover:bg-white/10 rounded-full transition"
                  >
                     Future City
                  </button>
                  <button
                    onClick={() => setPrompt("A peaceful forest path with sunlight filtering through trees")}
                    className="text-xs px-2 py-1 bg-white/5 hover:bg-white/10 rounded-full transition"
                  >
                     Forest
                  </button>
                </div>
              </div>

              {generating && (
                <div className="mt-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-primary-400">Generating...</span>
                    <span className="text-gray-400">{countdown}s</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className="h-full bg-gradient-to-r from-primary-500 to-pink-500"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-4">
                <Button
                  onClick={handleGenerate}
                  disabled={generating}
                  loading={generating}
                  size="lg"
                  icon={generating ? ClockIcon : SparklesIcon}
                  className="flex-1"
                >
                  {generating ? `Generating... ${countdown}s` : `Generate ${mediaType}`}
                </Button>

                {results.length > 0 && (
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={clearAllResults}
                    icon={TrashIcon}
                  >
                    Clear All
                  </Button>
                )}
              </div>
            </Card>

            {/* RESULTS GALLERY - SHOWS ALL GENERATED RESULTS */}
            {results.length > 0 && (
              <div className="mt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-white">
                    Generated Results ({results.length})
                  </h3>
                </div>
                <div className="space-y-4">
                  {results.map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <ResultDisplay
                        result={item.url}
                        mediaType={item.mediaType}
                        onDownload={handleDownload}
                        onShare={() => handleShare({ result_url: item.url })}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* History Sidebar */}
          <AnimatePresence>
            {showHistory && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-4"
              >
                <Card className="p-4 sticky top-20 max-h-[calc(100vh-100px)] overflow-y-auto">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-semibold text-white">History</h3>
                    <span className="text-xs text-gray-400">
                      {history.length} items
                    </span>
                  </div>

                  {history.length === 0 ? (
                    <div className="text-center py-8">
                      <ClockIcon className="h-12 w-12 mx-auto text-gray-600 mb-2" />
                      <p className="text-gray-400">No history yet</p>
                      <p className="text-sm text-gray-500">Generate something awesome!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {history.map((item) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="group relative bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-all cursor-pointer"
                          onClick={() => {
                            setPrompt(item.prompt);
                            setMediaType(item.media_type);
                            toast.success(`Loaded prompt from history`);
                          }}
                        >
                          <div className="flex items-start space-x-3">
                            <div className="text-2xl">
                              {item.media_type === 'text' && '📝'}
                              {item.media_type === 'image' && '🎨'}
                              {item.media_type === 'video' && '🎬'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-gray-300 truncate">
                                {item.prompt?.substring(0, 40)}...
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(item.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(item.id);
                              }}
                              className="p-1 hover:bg-white/10 rounded"
                            >
                              {favorites.includes(item.id) ? (
                                <HeartSolid className="h-4 w-4 text-red-400" />
                              ) : (
                                <HeartOutline className="h-4 w-4 text-gray-400" />
                              )}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleShare(item);
                              }}
                              className="p-1 hover:bg-white/10 rounded"
                            >
                              <ShareIcon className="h-4 w-4 text-gray-400" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (item.result_url) handleDownload(item.result_url);
                              }}
                              className="p-1 hover:bg-white/10 rounded"
                            >
                              <ArrowDownTrayIcon className="h-4 w-4 text-gray-400" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteHistoryItem(item.id);
                              }}
                              className="p-1 hover:bg-white/10 rounded"
                            >
                              <TrashIcon className="h-4 w-4 text-gray-400" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Studio;