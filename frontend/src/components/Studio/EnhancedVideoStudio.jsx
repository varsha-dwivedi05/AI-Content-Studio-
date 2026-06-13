import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  SparklesIcon, 
  ClockIcon, 
  ArrowDownTrayIcon,
  BoltIcon,
  RectangleGroupIcon,
  CameraIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import Button from '../UI/Button';
import Card from '../UI/Card';

const EnhancedVideoStudio = () => {
  // ===== STATE MANAGEMENT =====
  const [prompt, setPrompt] = useState('');
  const [priority, setPriority] = useState('fast');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [duration, setDuration] = useState(8);
  const [model, setModel] = useState('sora2');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [boostsRemaining, setBoostsRemaining] = useState(9);
  const [queueMessage, setQueueMessage] = useState('');

  // ===== BOOST SYSTEM =====
  const boostsTotal = 15;
  const boostPercentage = (boostsRemaining / boostsTotal) * 100;

  // ===== MODEL OPTIONS =====
  const models = [
    { id: 'sora2', name: 'Sora 2 (Bing)', icon: '🎬', best: 'Best quality + Audio' },
    { id: 'kling', name: 'Kling AI', icon: '🎥', best: 'Fast generation' },
    { id: 'runway', name: 'RunwayML', icon: '🎞️', best: 'Professional' },
  ];

  // ===== ASPECT RATIO OPTIONS =====
  const ratios = [
    { id: '16:9', name: '16:9', icon: '🖥️', desc: 'Widescreen' },
    { id: '9:16', name: '9:16', icon: '📱', desc: 'Vertical/Stories' },
    { id: '1:1', name: '1:1', icon: '📷', desc: 'Square' },
  ];

  // ===== DURATION OPTIONS =====
  const durations = [5, 8, 10, 15];

  // ===== PROGRESS SIMULATION =====
  useEffect(() => {
    let interval;
    if (generating) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + (priority === 'fast' ? 20 : 5);
        });
      }, priority === 'fast' ? 500 : 1000);
    }
    return () => clearInterval(interval);
  }, [generating, priority]);

  // ===== QUEUE MESSAGES =====
  const queueMessages = [
    "Your video's in the works...",
    "AI is crafting your masterpiece...",
    "Adding cinematic effects...",
    "Almost there! Rendering final frames...",
    "Just a few more seconds...",
  ];

  useEffect(() => {
    if (generating) {
      let index = 0;
      const interval = setInterval(() => {
        setQueueMessage(queueMessages[index % queueMessages.length]);
        index++;
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [generating]);

  // ===== GENERATE FUNCTION =====
  const handleGenerate = () => {
    if (!prompt.trim()) {
      toast.error('Please describe what you want to create');
      return;
    }

    if (priority === 'fast' && boostsRemaining <= 0) {
      toast.error('No fast generations left. Use normal mode or wait for tomorrow!');
      return;
    }

    setGenerating(true);
    setProgress(0);
    setResult(null);
    setQueueMessage(queueMessages[0]);

    // Simulate API call
    setTimeout(() => {
      setResult({
        url: '/api/video/sample',
        duration: duration,
        aspectRatio: aspectRatio,
        model: model,
      });
      
      if (priority === 'fast') {
        setBoostsRemaining(prev => prev - 1);
        toast.success(`✨ Video generated! ${boostsRemaining - 1} boosts remaining`);
      } else {
        toast.success('🎬 Video generated successfully!');
      }
      
      setGenerating(false);
      setProgress(100);
    }, priority === 'fast' ? 5000 : 15000);
  };

  // ===== CONFETTI ON SUCCESS =====
  useEffect(() => {
    if (result && !generating) {
      // Simple confetti simulation
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          toast('✨', { icon: '🎉' });
        }, i * 200);
      }
    }
  }, [result, generating]);

  return (
    <div className="space-y-6">
      {/* ===== FEATURE 1: BOOST COUNTER (Like Bing) ===== */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 rounded-2xl p-6 shadow-2xl"
      >
        <div className="flex justify-between items-center">
          <div>
            <div className="flex items-center space-x-2">
              <BoltIcon className="h-6 w-6 text-yellow-300" />
              <span className="text-white font-semibold">Bing Boost System</span>
            </div>
            <p className="text-blue-100 text-sm mt-1">Powered by Sora 2 • Audio Ready</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-white">{boostsRemaining}</div>
            <div className="text-xs text-blue-200">fast remaining</div>
            <div className="text-xs text-blue-200">of {boostsTotal} daily</div>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="mt-4">
          <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${boostPercentage}%` }}
              className="h-full bg-yellow-400 rounded-full"
            />
          </div>
          <p className="text-xs text-blue-200 mt-2">
            {boostsRemaining} fast generations left today • Resets at midnight
          </p>
        </div>
      </motion.div>

      {/* ===== FEATURE 2: PROMPT INPUT ===== */}
      <Card className="p-6">
        <label className="block text-white font-medium mb-2">
          Describe the video you want to create
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="A serene mountain landscape with a flowing river, golden hour lighting, cinematic style, with soft ambient music..."
          rows={3}
          className="input-field w-full resize-none"
          disabled={generating}
        />
        <p className="text-xs text-gray-500 mt-2">
          Include subject, background, style, mood, and audio preferences
        </p>
      </Card>

      {/* ===== FEATURE 3: MODEL SELECTOR (Multi-Model) ===== */}
      <div>
        <h3 className="text-white font-medium mb-3">Select AI Model</h3>
        <div className="grid grid-cols-3 gap-3">
          {models.map((m) => (
            <button
              key={m.id}
              onClick={() => setModel(m.id)}
              className={`p-4 rounded-xl transition-all ${
                model === m.id
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              <div className="text-2xl mb-2">{m.icon}</div>
              <div className="font-semibold text-sm">{m.name}</div>
              <div className="text-xs opacity-75 mt-1">{m.best}</div>
            </button>
          ))}
        </div>
      </div>

      {/* ===== FEATURE 4: CONTROLS ROW (Aspect Ratio + Duration + Priority) ===== */}
      <div className="grid grid-cols-3 gap-4">
        {/* Aspect Ratio - Like Bing */}
        <Card className="p-4">
          <label className="block text-gray-400 text-sm mb-2 flex items-center">
            <RectangleGroupIcon className="h-4 w-4 mr-1" />
            Aspect Ratio
          </label>
          <div className="flex space-x-2">
            {ratios.map((r) => (
              <button
                key={r.id}
                onClick={() => setAspectRatio(r.id)}
                className={`flex-1 py-2 px-1 rounded-lg text-xs transition-all ${
                  aspectRatio === r.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                <div>{r.icon}</div>
                <div>{r.name}</div>
              </button>
            ))}
          </div>
        </Card>

        {/* Duration - Like Bing */}
        <Card className="p-4">
          <label className="block text-gray-400 text-sm mb-2 flex items-center">
            <ClockIcon className="h-4 w-4 mr-1" />
            Duration
          </label>
          <select
            value={duration}
            onChange={(e) => setDuration(parseInt(e.target.value))}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
            disabled={generating}
          >
            {durations.map((d) => (
              <option key={d} value={d}>{d} seconds</option>
            ))}
          </select>
        </Card>

        {/* Priority - Like Bing screenshot */}
        <Card className="p-4">
          <label className="block text-gray-400 text-sm mb-2 flex items-center">
            <BoltIcon className="h-4 w-4 mr-1" />
            Priority
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
            disabled={generating}
          >
            <option value="fast">Fast ({boostsRemaining} free left)</option>
            <option value="normal">Normal (unlimited, slower)</option>
          </select>
        </Card>
      </div>

      {/* ===== FEATURE 5: GENERATE BUTTON ===== */}
      <Button
        onClick={handleGenerate}
        disabled={generating}
        loading={generating}
        size="lg"
        icon={SparklesIcon}
        className="w-full text-lg py-4"
      >
        {generating ? `Generating with ${model.toUpperCase()}...` : 'Generate Video'}
      </Button>

      {/* ===== FEATURE 6: QUEUE MESSAGE (Like Bing screenshot) ===== */}
      <AnimatePresence>
        {generating && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="p-8 text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="inline-block mb-4"
              >
                <ClockIcon className="h-16 w-16 text-blue-400" />
              </motion.div>
              
              <h3 className="text-2xl font-bold text-white mb-3">
                {queueMessage}
              </h3>
              
              <p className="text-gray-400 mb-6">
                It will be ready in a few minutes. Feel free to explore and get inspired while you wait!
              </p>

              {/* Progress Bar */}
              <div className="max-w-md mx-auto">
                <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-3">
                  {progress}% complete • Using {model === 'sora2' ? 'Sora 2 with Audio' : model}
                </p>
                <p className="text-xs text-gray-600 mt-2">
                  Priority: {priority === 'fast' ? 'Fast Mode' : 'Normal Mode'}
                </p>
              </div>

              {/* Fun facts while waiting */}
              <div className="mt-6 text-xs text-gray-600">
                <p>✨ Sora 2 can generate audio along with video</p>
                <p>🎬 {boostsRemaining} fast generations remaining today</p>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== FEATURE 7: RESULT DISPLAY ===== */}
      <AnimatePresence>
        {result && !generating && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">✨ Your Video is Ready!</h3>
                  <p className="text-sm text-gray-400">
                    {duration}s • {aspectRatio} • {model} • Audio included
                  </p>
                </div>
                <Button variant="secondary" size="sm" icon={ArrowDownTrayIcon}>
                  Download
                </Button>
              </div>
              
              <div className="bg-dark-300 rounded-xl p-12 text-center border-2 border-dashed border-blue-500/30">
                <div className={`text-8xl mb-4 ${aspectRatio === '9:16' ? 'rotate-90' : ''}`}>
                  🎬
                </div>
                <p className="text-blue-400 font-medium mb-2">Preview</p>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  Your video has been generated with {model} and includes synchronized audio.
                </p>
                <div className="flex justify-center space-x-4 mt-4 text-xs text-gray-600">
                  <span>🎵 With audio</span>
                  <span>🎥 {aspectRatio}</span>
                  <span>⏱️ {duration}s</span>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== BONUS: Daily Reset Timer ===== */}
      <div className="text-xs text-center text-gray-600 mt-4">
        <p>Boosts reset daily • Fast mode: {boostsRemaining}/15 remaining</p>
      </div>
    </div>
  );
};

export default EnhancedVideoStudio;